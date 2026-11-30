# Phase spec: F4a · Content protection

Status: DONE (approved by the author 2026-11-29, "Accetto tutto, procedi"; license CC BY-NC-ND 4.0 chosen by the author 2026-11-30, D-E)  ·  Roadmap: docs/ROADMAP.md  ·  Date opened: 2026-11-29

## Objective (one sentence)

Articles are protected the ways that actually work on a public static site (declared license, provable authorship, AI-training opt-out, summary-only feed) without any client-side copy blocking.

## Scope
In: license notice in footer and feed; absolute canonical per page; visible machine-readable publication date; `robots.txt` training opt-out for vendor-documented tokens; summary-only RSS; a post-build check that enforces all of this in CI.
Out (explicitly): client-side copy blocking (`user-select: none`, copy/contextmenu handlers), invisible watermarks (zero-width characters, text variants), edge/proxy bot blocking (belongs to F3 if Cloudflare is adopted), monitoring and takedowns (author's manual process).

## Design decisions
- Copy blocking is forbidden, not merely omitted: it breaks accessibility (F1-2, F1-4) and is bypassed in seconds. `scripts/check-dist.mjs` fails the build output if it appears.
- `robots.txt` blocks only **training** tokens. Search and user-initiated agents stay allowed so the site remains findable. Default chosen by the agent; the author may widen it (e.g. block OAI-SearchBot) as part of D-E.
- `CCBot` is included although Common Crawl data is also used for search indexing, not only training (source below). Revisit if the author prefers maximum discoverability.
- The feed already carried only `description` (no `content:encoded`); this spec makes that an enforced invariant.

## Sources (retrieved 2026-11-29)
Direct fetches of vendor pages were blocked by the session network proxy; contents were obtained through web search over the official domains. Re-verify by direct reading when possible.
- OpenAI, GPTBot = training opt-out, OAI-SearchBot = search: https://developers.openai.com/api/docs/bots
- Anthropic, ClaudeBot: https://support.anthropic.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler
- Google, Google-Extended does not affect Search inclusion or ranking: https://developers.google.com/crawling/docs/google-extended
- Common Crawl, token CCBot: https://commoncrawl.org/ccbot , https://commoncrawl.org/faq
- Apple, Applebot-Extended (does not crawl; governs training use; search unaffected): https://support.apple.com/en-us/119829
- Creative Commons, CC BY-NC-ND 4.0 name and URL: https://creativecommons.org/licenses/by-nc-nd/4.0/ (Italian legal code: https://creativecommons.org/licenses/by-nc-nd/4.0/legalcode.it), retrieved 2026-11-30
- Meta, Meta-ExternalAgent (training); Meta-ExternalFetcher may bypass robots.txt: https://developers.facebook.com/documentation/sharing/webmasters/web-crawlers

## Acceptance criteria

| # | Criterion | How to verify | Result | Evidence |
|---|---|---|---|---|
| F4a-1 | License notice in the footer of every page (and `<link rel="license">` in head) | `check-dist.mjs` | PASS | 4/4 pages; negative test: removed footer link detected; screenshots in 3 themes, desktop and 375 px, no overflow (2026-11-30) |
| F4a-2 | License in the RSS channel (`<copyright>`) | `check-dist.mjs` | PASS | `<copyright>Testi con licenza CC BY-NC-ND 4.0: https://creativecommons.org/licenses/by-nc-nd/4.0/`; negative test detected |
| F4a-3 | Every HTML page has exactly one absolute canonical on `https://www.gagliano.dev`, equal to its own path | `node scripts/check-dist.mjs` | PASS | 4/4 pages (5/5 with the draft article temporarily published); negative test: altered canonical detected |
| F4a-4 | Article pages show a `<time datetime>` publication date | `check-dist.mjs` | PASS | verified with `prova-formule` temporarily set `draft: false` (reverted, not committed) |
| F4a-5 | `robots.txt` disallows the 6 sourced training tokens site-wide and never disallows `*`, Googlebot, Applebot, OAI-SearchBot, Bingbot | `check-dist.mjs` | PASS | negative test: removed CCBot and added a Googlebot disallow, both detected |
| F4a-6 | Feed contains no full article text (`content:encoded`) | `check-dist.mjs` | PASS | 1 item with the article published, 0 `content:encoded`; the negative test was vacuous (feed had 0 items) |
| F4a-7 | No `user-select:none` and no copy/contextmenu interception in the output | `check-dist.mjs` | PASS | negative test: injected `user-select:none` detected |
| F4a-8 | The check runs in CI after the build | `.github/workflows/test.yml` | PASS | Test run #7 on `2e16d23`, step 8 `check-dist.mjs` success: https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/46319244386 |

## Constraints
- Language: agent-facing files in English; human-facing text in Italian.
- The license text is the author's choice; the agent does not pick it.
- `TRAINING_BOTS` in `scripts/check-dist.mjs` must stay in sync with `public/robots.txt` and the sources above.

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. Gate owner: the author.

## Findings log (append-only, dated, never revisionist)
- 2026-11-29: canonical and visible date already existed (`Base.astro`, `p/[...slug].astro`); the feed was already summary-only. Work reduced to robots, license and an enforcing check.
- 2026-11-29: vendor documentation hosts unreachable from the session proxy (ENOTFOUND); sources taken from web search results on the official domains.
- 2026-11-30: license notice carries no author name: none is stated in the repository and the agent does not infer it. Attribution currently points to the site. Adding a name is an author decision.
