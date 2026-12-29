# Phase spec: H1 · Hosting on Cloudflare, new domains, local Docker

Status: IN PROGRESS (spec approved by the author on 2026-12-12: «Approvata con le tue raccomandazioni, redirect gagliano.dev per 12 mesi»)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-12

## Objective (one sentence)
Serve the site from Cloudflare Workers (static assets only) at `https://run-off-at-the-mouth.me`, send `.net`, `.info` and `www.` to it with one 301 each, publish only after the gates pass, give every pull request a login-protected preview, add a Docker environment that behaves like production, and then make the repository private, all without downtime and without losing a published URL.

## Author's request (verbatim, 2026-12-12)
> Prima domanda: ho acquistato altri 3 domini su squarespace
> * run-off-at-the-mouth.me
> * run-off-at-the-mouth.net
> * run-off-at-the-mouth.info
>
> vorrei collegarli al mio blog e lasciare "gagliano.dev" come alternativa per altri lavori futuri.
> Ogni nuovo DNS deve portare alla stessa fonte, impostando come principale il run-off-at-the-mouth.me - gli altri farebbero redirect forzato su di esso.
>
> Seconda domanda: vorrei hostare il blog in un "posto" più sicuro, dove il repo non sia necessariamente pubblico e dove possa continuare a lavorare con github mantenendo il repo privato e solo i contenuti pubblicati pubblici. […] Il must to have sarebbe lavorare come oggi con il repo privato ed una sezione online (anche locale) su cui fare test agentici e umani per poi pubblicare sul nuovo host. Per il locale userei un hosting locale IIS o un ambiente dockerizzato che però dovresti configurarmi tu. Come IDE posso usare Webstorm/Rider in licenza personale con AIDE come Cursor/Antigravity/VSCode.

Author's choice (2026-12-12): «Cloudflare Workers con asset statici. Scrivi la spec di questa fase (migrazione su Cloudflare, domini, Docker locale).»

## Current state (measured in the repo on 2026-12-12)
- Host: GitHub Pages, deployed by `.github/workflows/deploy.yml` (`withastro/action@v6` + `actions/deploy-pages@v5`) on every push to `main`. The deploy does **not** wait for `Test`: the two workflows run independently.
- Canonical origin `https://www.gagliano.dev` is hard-coded in `astro.config.mjs:11` (`site`), `public/CNAME`, `public/robots.txt:26` (sitemap), `scripts/check-dist.mjs:9` (`SITE`), `src/pages/[colophon].astro:67` (hosting copy), `README.md:3`, `scripts/Test-Dns.ps1` and `scripts/Test-Site.ps1` (GitHub IPs, apex→www, HTTP→HTTPS), `.github/workflows/verify-domain.yml` (default `gagliano.dev`). Also in `src/content/posts/_esempio-di-articolo.md:22`: that is content, which belongs to the article sessions (CLAUDE.md rule 10), so this phase leaves it alone.
- Build output: 169 files, 60 MB in total; the largest file is `dist/audio/remote-sub-rosa-02.ogg` at 6.8 MB.
- GitHub Actions usage over the 30 days up to 2026-12-12 (`gh api …/actions/runs`, start-to-update wall time per run, all workflows): **≈ 2,656 min**.
  - `Test`: 213 runs, ≈ 2,379 min. It has two parallel jobs, `test` and `visual`, and each job is billed separately, so the billable figure is higher than the wall time.
  - `Update visual references`: ≈ 123 min.
  - Copilot review: ≈ 105 min.
  - `Deploy`: ≈ 37 min.
  - Today the repository is public, so none of this is billed.

## Sources retrieved in the session (2026-12-12)
Direct fetches of `developers.cloudflare.com`, `www.cloudflare.com` and `support.squarespace.com` are blocked by this session's network. The Cloudflare and Squarespace facts below come from search-result extracts of those official pages, not from reading the pages; implementation re-checks each one (finding required).
- Cloudflare recommends Workers over Pages for new projects. A static site needs no Worker script: `assets.directory` points at the build output ([Workers best practices](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/)). A Worker cannot serve a custom domain unless Cloudflare manages that domain's nameservers ([migrate from Pages](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/)).
- Workers Free plan: 20,000 asset files per version, 25 MiB per file, up to 100 `_headers` rules, and static asset requests are free and unlimited ([Workers limits](https://developers.cloudflare.com/workers/platform/limits/)).
- Previews: there is one preview URL per branch, posted on the PR. Previews are public by default, and Cloudflare Access can protect workers.dev, version and preview URLs ([Previews](https://developers.cloudflare.com/workers/previews/), [Workers Builds GitHub integration](https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/)).
- Zero Trust Free plan: up to 50 users at $0, and a payment method is required at sign-up ([plans](https://www.cloudflare.com/plans/), [Access](https://www.cloudflare.com/sase/products/access/)).
- Single Redirects: 10 rules per zone on the Free plan. Rules work only on proxied DNS records ([Redirects](https://developers.cloudflare.com/rules/url-forwarding/)).
- Squarespace domains can use custom nameservers (DNS → Domain Nameservers, 2 to 13 entries, up to 48 h to propagate). Once they do, the Squarespace DNS records stop applying, so MX and DKIM records must be re-created at the new provider ([Squarespace](https://support.squarespace.com/hc/en-us/articles/4404183898125-Review-change-or-reset-your-domain-s-nameservers)).
- GitHub Pages from a private repository is not listed for GitHub Free. Pro lists GitHub Pages under private-repository features ([GitHub plans](https://docs.github.com/en/get-started/learning-about-github/githubs-plans), read directly). Therefore **making the repo private before the new host is live would take the current site offline.**
- GitHub Actions allowance for private repos on GitHub Free: the sources conflict (2,000 min/month in one version of the docs, "$12 of included compute" in another, [GitHub plans](https://docs.github.com/en/get-started/learning-about-github/githubs-plans)). It is **not verified**, and the author checks it on the account's billing page (decision H1-D3).

## Author decisions needed before coding
| # | Decision | Options | Agent's recommendation |
|---|---|---|---|
| H1-D1 | What happens to `www.gagliano.dev` and `gagliano.dev` after the move | (a) 301 that keeps path and query to `.me` for a period the author sets, then the domain is free; (b) free at once: published links, search results and RSS subscriptions on the old origin break | (a). Feed readers that follow redirects keep their subscription. Note: the item links in the feed change origin, so some readers may show the items as new once (not measurable beforehand) |
| H1-D2 | Records on the four domains that must survive the nameserver change (mail, verification TXT, other services) | a list from the author | **This is a fact, not a choice:** the agent cannot see Squarespace's DNS. Without the list, step A stops |
| H1-D3 | Actions minutes once the repo is private (≈ 2,656 min of wall time per 30 days today) | (a) on every push, run only the fast `test` job; run `visual` on PRs marked ready, on demand, and before every merge; (b) run `visual` inside the pinned Playwright Docker image (same image locally and on CI), so references also match locally and the author can run the suite at home; (c) a self-hosted runner on the author's machine; (d) pay for overage or a plan | (a)+(b). (b) also removes the long-standing "local refs do not match CI" problem (CLAUDE.md rule 6), but every visual reference must be generated again once. (c) puts CI on a home machine that is not always on |
| H1-D4 | Who builds and deploys | (a) GitHub Actions: gates, then `wrangler deploy`, using a scoped API token kept as a repository secret; (b) Workers Builds (Cloudflare builds straight from the repo) | (a): production is published **only if the gates pass**, which is not the case today, and there is one pipeline. (b) would deploy `main` even with red tests |
| H1-D5 | Who may open previews | e-mail addresses allowed by Access (one-time PIN) | The author's addresses only. They are kept **only** in Cloudflare, never in the repo |
| H1-D6 | HSTS on `.me` (unlike `.dev`, `.me` is not on the HSTS preload list) | (a) `Strict-Transport-Security: max-age=31536000` without `includeSubDomains`/`preload`; (b) also preload, which is hard to undo | (a) |

### Decisions taken (2026-12-12, author: «Approvata con le tue raccomandazioni, redirect gagliano.dev per 12 mesi»)
- **H1-D1 → (a)** 301 keeping path and query from `gagliano.dev` and `www.gagliano.dev` to `.me` for **12 months** from the day the redirect goes live (step D3). After that the domain is free. The end date is recorded in the findings when D3 happens.
- **H1-D3 → (a)+(b)** The fast `test` job runs on every PR push. The `visual` job runs on PRs that are not drafts, on demand, and before every deploy, inside the pinned Playwright Docker image, both locally and on CI. All visual references are regenerated once, inside that image.
- **H1-D4 → (a)** Deploy from GitHub Actions: the gates run first, then `wrangler deploy`.
- **H1-D5 →** Previews are restricted by Access to the author's e-mail addresses, which are set by the author in Cloudflare only.
- **H1-D6 → (a)** `max-age=31536000`, without `includeSubDomains` and without `preload`.
- **H1-D2** stays open. It is a fact the author must supply: the list of records to keep on the four domains. It blocks only the nameserver change (step A) and does not block steps B and C.

Decided by the author and fixed here: Cloudflare Workers with static assets; `run-off-at-the-mouth.me` **apex** is canonical; `.net`, `.info` and `www.run-off-at-the-mouth.me` get a forced redirect to it; local environment in Docker, configured by the agent; GitHub stays the source of truth.

## Scope
In:
- **A. Cloudflare and DNS (author's hands, agent's checklist).**
  - The agent writes `docs/H1-guida.md` in Italian. For each domain it gives: the zone to add, the nameserver change on Squarespace, which records to re-create (from H1-D2), the proxied placeholder records and the redirect rule, the Access application and its policy, and the API token with the minimum scope.
  - The author performs these steps. The agent never holds Cloudflare or Squarespace credentials.
- **B. Code.**
  - `wrangler.jsonc`: assets only, `dist/`, a real 404 status, and a pinned `compatibility_date`.
  - `public/_headers`: security headers, long cache for `/_astro/*`, and HSTS per H1-D6.
  - `site` set to `https://run-off-at-the-mouth.me`; `public/CNAME` removed; `robots.txt` sitemap and `check-dist` `SITE` updated.
  - Colophon hosting paragraph: the agent drafts the Italian wording and the author approves it.
  - README.
  - `deploy.yml` rewritten: gates, then `wrangler deploy`.
  - A preview job per PR (H1-D4).
  - `Test-Dns.ps1`, `Test-Site.ps1` and `verify-domain.yml` rewritten for Cloudflare and the four domains.
  - CI changes per H1-D3.
- **C. Local Docker.** `compose.yaml` with three services:
  - `dev`: `astro dev` with hot reload, source mounted.
  - `preview`: the built `dist/` served by `wrangler dev`, which runs the same workerd runtime and asset rules as production, so trailing slashes, the 404 page and `_headers` behave as they will online.
  - `test`: Playwright in the image pinned to the project's `@playwright/test` version.
  - The images are pinned and the setup works on Linux and on Windows with Docker Desktop (WSL2).
  - Usage notes for WebStorm, Rider and VS Code (or forks) in `docs/H1-guida.md`. No IDE-specific files are committed.
- **D. Cut-over in this order, each step reversible until the one after it.**
  1. Zones for `.me`, `.net` and `.info` on Cloudflare; first deploy to `.me` while GitHub Pages keeps serving `gagliano.dev`.
  2. Verify `.me` (criteria H1-1 … H1-9).
  3. Move `gagliano.dev` to Cloudflare **with the GitHub Pages records copied first** (no visible change), then apply H1-D1.
  4. Disable GitHub Pages.
  5. Only then, and only on the author's word, make the repo private.
- **E. Rollback.** Until step D4, rolling back means pointing `gagliano.dev` back to the GitHub Pages records. The procedure is written in the guide and tried once, before D3, on the duplicated records.

Out (explicitly):
- Any change to articles or their text (article sessions).
- F3 features (comments, reactions, Workers with code, databases).
- IIS: the author offered it, and Docker was chosen because it reproduces production's runtime.
- Email hosting on the new domains.
- Analytics.
- Using `gagliano.dev` for "altri lavori futuri", beyond what H1-D1 decides.
- Buying any plan.

## Acceptance criteria (each binary, each with a verification command or measurement)

| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| H1-1 | `https://run-off-at-the-mouth.me/` serves the site from Cloudflare Workers | `curl -sI` shows `200` and a `server: cloudflare` / `cf-ray` header; Workers dashboard deployment id matches the CI run | NOT-VERIFIED | |
| H1-2 | Every URL of the old sitemap answers on `.me` with the same content | script: for each `<loc>` in `www.gagliano.dev/sitemap-*.xml` (taken before cut-over), the same path on `.me` returns 200 and the same `<title>`; 0 failures | NOT-VERIFIED | |
| H1-3 | Path without trailing slash and unknown path behave as today | `/leggi` → single redirect to `/leggi/`; `/non-esiste` → status 404 with the site's 404 page | NOT-VERIFIED | |
| H1-4 | `.net`, `.info`, `www.run-off-at-the-mouth.me` → `.me` apex with **one** 301, path and query kept, over HTTP and HTTPS | `curl -sI` on `http(s)://{host}/leggi/?q=x` for each host: first hop 301, `Location: https://run-off-at-the-mouth.me/leggi/?q=x` | NOT-VERIFIED | |
| H1-5 | HTTP → HTTPS on every host; valid certificates; HSTS per H1-D6 | `Test-Site.ps1` on the four domains is green; `openssl s_client` shows the expected SAN; header present as decided | NOT-VERIFIED | |
| H1-6 | Canonical origin changed everywhere it is generated | `check-dist` fails if any `dist/` file contains `gagliano.dev` (example post excluded and listed) and passes on the build; canonical, OG, sitemap, RSS and `robots.txt` use `https://run-off-at-the-mouth.me` | NOT-VERIFIED | |
| H1-7 | Production is published only after the gates pass | `deploy.yml`: the deploy job `needs` the gate job; a deliberately failing test on a throw-away branch stops a dry run (`wrangler deploy --dry-run`); run links | NOT-VERIFIED | |
| H1-8 | Every PR gets a preview, and it is not public | PR comment or job output shows the preview URL; anonymous `curl -sI` gets a redirect to the Access login (not 200); the author opens it after the PIN | NOT-VERIFIED | |
| H1-9 | The `workers.dev` production URL is not a public duplicate | `workers_dev` disabled, or anonymous request redirected to Access; `curl -sI` | NOT-VERIFIED | |
| H1-10 | `gagliano.dev` handled as H1-D1 decides | (a) `curl -sI https://www.gagliano.dev/leggi/?q=x` → one 301 to the same path and query on `.me`, apex too; (b) whatever the author specifies | NOT-VERIFIED | |
| H1-11 | No record listed in H1-D2 lost | each listed record queried via DoH after the switch returns the same value as before (table in the findings) | NOT-VERIFIED | |
| H1-12 | Local Docker works and behaves like production | `docker compose up preview`: H1-3 checks pass against `localhost`; `docker compose up dev` reloads on a file save; `docker compose run test` runs the suite; checked on Linux by the agent and on Windows by the author | NOT-VERIFIED | |
| H1-13 | CI plan per H1-D3 in place and measured | workflow triggers as decided; after 7 days the minutes measured with the same `gh api` method are projected below the author's verified allowance | NOT-VERIFIED | |
| H1-14 | Rollback tried before step D3 | guide steps run on the duplicated records; the site stays served by Pages; finding with timestamps | NOT-VERIFIED | |
| H1-15 | No secret in the repo | `git log -p` grep for token patterns and the Access e-mails: 0 hits; secrets only in GitHub repository secrets and Cloudflare | NOT-VERIFIED | |
| H1-16 | Repo private, site still public, nothing else broken | done last on the author's word: repo `private: true` via `gh api`; H1-1, H1-4 and H1-10 re-run green; CI runs green on a test PR | NOT-VERIFIED | |
| H1-17 | All gates green; 3 themes × 390/1280 on `.me` visually equal to the references; no overflow | CLAUDE.md rule 6 gates; the visual suite run against the `.me` origin | NOT-VERIFIED | |

## Constraints
- Language: agent-facing files in English. The guide, the colophon text and the ROADMAP are in Italian.
- Never invent content, records or settings: DNS records, e-mails and account choices come from the author.
- The agent never asks for, sees or stores Cloudflare, Squarespace or GitHub credentials. Tokens go straight from the author into the GitHub and Cloudflare UIs.
- Every claim about a provider is tied to a source retrieved in the session, and implementation re-reads each source in the list above (blocked hosts: the author can allow `developers.cloudflare.com` and `support.squarespace.com` for this session's environment).
- The current site stays online at every step until D4. No force-push. Merge to `main` only on the author's request.

## Estimate (conservative, traceable)
- Agent work (B and C, plus D support): **2–3 working days**.
  - The largest part is CI and visual references if H1-D3 (b) is chosen: every reference is regenerated and checked.
- Author work (A): about **1–2 hours** at the Cloudflare and Squarespace dashboards, plus up to **48 h** of nameserver propagation per Squarespace's own figure, which can overlap with B.
- Calendar: 4–6 days end to end, with the critical path on the author's DNS steps.

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-12: Spec opened after the author chose Cloudflare Workers with static assets. Decisions H1-D1…D6 are open. Facts measured: 169 files and 60 MB in `dist/`, largest file 6.8 MB (within 25 MiB); about 2,656 min of Actions wall time over 30 days. Today `deploy.yml` does not depend on `Test`. Cloudflare and Squarespace documentation pages could not be fetched directly from this session (proxy), so their facts come from search extracts.
- 2026-12-12: The author approved the spec with the agent's recommendations and chose a 12-month redirect for `gagliano.dev`. H1-D2 (the records to keep) is still awaited. Implementation of B and C started on branch `ccr-f8d4a9f1-h09g9z`.
- 2026-12-12: Implementation of B and C on the branch, before any Cloudflare account exists:
  - **Configuration.** `wrangler.jsonc` holds assets only; `wrangler` is pinned to 4.169.0, released 2026-11-27. `wrangler deploy --dry-run` reads `dist/` without errors.
  - **Headers.** `public/_headers` sets HSTS `max-age=31536000` (H1-D6), `nosniff`, Referrer-Policy, X-Frame-Options SAMEORIGIN and Permissions-Policy, plus an immutable cache on `/_astro/*`. No CSP was added: it is out of scope and could break the inline scripts.
  - **Canonical origin.** `site` now points to `.me` and `public/CNAME` is removed.
  - **`check-dist` section 13.**
    - It fails if any text file in `dist/` names `gagliano.dev`, if `dist/CNAME` exists, or if HSTS differs from H1-D6.
    - On the first build it caught the colophon hosting paragraph, which has been rewritten. The new wording awaits the author's approval.
    - Negative test on a broken copy of `dist/` (old origin in index.html, CNAME added, `preload` added to HSTS): 3 failures, as expected.
  - **Local measurement with `wrangler dev`** (workerd, the same asset rules as production):
    - `/` returns 200.
    - `/leggi` returns **307** to `/leggi/`. GitHub Pages answers **301** today (checked on the live site with `curl -sI`). The trailing-slash redirect of Workers static assets is a temporary one. Internal links already end with a slash (`trailingSlash: 'always'`), so this affects only links typed or shared without the slash. H1-3 asks for a single redirect, not a 301, so it still holds; the author is told.
    - `/non-esiste` returns 404 with the site's 404 page.
    - Headers are present.
  - **Docker.**
    - `compose.yaml` has the services `dev`, `preview` and `test`, all on the `mcr.microsoft.com/playwright:v1.63.0-noble` image (Node 24.20.0). `node_modules` lives in a named volume.
    - Checked here on Linux. `preview` gives the same answers as above. `dev` serves pages and showed an edit to the colophon paragraph within 4 s.
    - This sandbox needs an extra compose file, not committed, for its proxy CA.
  - **PowerShell scripts.** `Test-Dns.ps1` and `Test-Site.ps1` were rewritten for Cloudflare and parse with 0 errors (pwsh 7.4 in Docker). A dry run of `Test-Site.ps1` against the live `www.gagliano.dev` reports what is expected: 200, content present, 301 on `/leggi`, 404, and errors on the checks GitHub Pages cannot meet (no `cf-ray`, no HSTS).
  - **Finding for the DOC phase.** `src/lib/markdown/rehype-repo-sources.mjs` links the «Come è fatto» sources to `github.com/JacoVame/run-off-at-the-mouth/blob/main/…`. With a private repository those links would fail for readers. DOC is not published yet; this is a decision for the DOC phase, raised before H1-16.
  - **Finding for step D3.** `gagliano.dev` carries Squarespace email forwarding (MX/SPF records for Mailgun, `docs/F0-guida.md` step 6). Whether that forwarding keeps working once the nameservers move to Cloudflare was not verified, so the author must decide about mail before step D3.
- 2026-12-12: **Visual suite in Docker.** `docker compose run --rm test` (the CI image) ran the full suite in 4.4 min: 234 passed, 7 failed, 2 skipped.
  - All 7 failures come from the intended change to the colophon wording: 6 full-page screenshots are taller, and one test (F4d-3) expected «Su GitHub Pages»; that test now expects «Su Cloudflare Workers».
  - Every other screenshot, taken inside the container, matched the references generated on the plain `ubuntu-latest` runner within the 2% tolerance.
  - The references are regenerated once inside the image (`[visual-refs]`), per H1-D3 (b).
- 2026-12-12: **`npm audit` after adding wrangler 4.169.0.** It went from 4 moderate to 4 moderate + 3 high. The high ones come from `ws@8.21.0` through miniflare (GHSA-37g9-w4hg-h9qr).
  - Wrangler 4.171.1 already uses `ws@8.23.1`, but it was released on 2026-12-07, less than two weeks ago.
  - Fix chosen: `overrides.ws = 8.23.1`, keeping the older wrangler. Audit is back to the 4 moderate issues that were already there (`css-what`). `wrangler dev` and `--dry-run` still work.
- 2026-12-12: References regenerated inside the Playwright image by `Update visual references` (bot commit ffb1291). 32 files changed: 6 colophon files with the new wording, and small rendering changes on esplora, saggio, trucco, leggi (corallo/viola), home-ambra and colophon3d-musica. Checked by eye: colophon neon-viola 1280 (lower half) and esplora ambra 1280.
- 2026-12-12: The author approved the new colophon wording for «Dove vive» («Testo del colophon approvato»).
- 2026-12-12: **Failed `visual` job on fb519b8** (a docs-only commit after the green 5fa7f5c).
  - Two fps tests fell under the bar: F4c-41 home camera at 40.7 fps (bar 45) and F4c-50 twist at 49.0 fps, where the F4c-50 movement check (> 40) received exactly 40. Every scene in that run measured slower than on 5fa7f5c (e.g. esplora 46.6 vs 53.5), so the runner host itself was slower.
  - The single allowed re-run of the same commit was green: 241 passed, home camera 52.6 fps (job 150749694780).
  - History of the home-camera scene: 46.1–59.0 fps on the plain runner over the 11 earlier runs read (main a6d2795 and 10 PR runs); 54.1, 48.6, 40.7 and 52.6 fps in the four container runs.
  - The margin over 45 is thin on both runner setups. Whether the container lowers it cannot be told from four samples: to be watched, not concluded.
- 2026-12-12: **H1 paused by the author:** «mettiamo in coda per adesso la migrazione del dominio perché non ho modo adesso di configurare nulla».
  - PR #43 stays open as a draft and is **not** merged. Merging it would switch the deploy to Cloudflare, which has no account or secrets yet, while the canonical origin would already point at a domain that does not serve the site.
  - The live site stays on GitHub Pages at `www.gagliano.dev`, unchanged.
  - To resume: steps 0–4 of `docs/H1-guida.md`, then «merge H1».
- 2026-12-29: **H1 resumed by the author** (thread «Spostare il sito su Cloudflare»). Author answers: `gagliano.dev` → 301 to `.me` (H1-D1 unchanged); `.net` and `.info` are still owned and redirect to `.me`; `.me` is the only address; no mail is used on `gagliano.dev`, so the Mailgun MX/SPF records are not carried over; `gagliano.dev` reported as verified on GitHub, confirmation of *Verified domains* in the profile asked (a past HTTPS certificate does not prove it). GitHub plan and Actions allowance not yet read by the author.
- 2026-12-29: **PR #43 not merged, redone from `main` (eb9dca4)** on branch `claude/project-thread-vg3jof`: #43 was 240 commits behind and predates the OFFLINE switch.
  - Ported: `wrangler.jsonc`, `public/_headers`, `preview.yml`, the H1-D3 triggers and the Playwright container in `test.yml` and `visual-refs.yml`, Docker files, the PowerShell scripts, `verify-domain.yml`, README, canonical origin, robots, CNAME removed, colophon «Dove vive» wording approved on 2026-12-12.
  - **OFFLINE kept** in `deploy.yml`: with the file present the deploy uploads `offline/` plus `_headers`. Measured with `wrangler dev` on the staged folder: `/` 200, `/leggi/` and `/chi/` 404, all with the placeholder title, as on GitHub Pages.
  - `check-dist` hosting checks are section 15 (sections 13 and 14 now belong to «Chi sono» and the Leggi brain).
  - wrangler 4.174.0 (released 2026-12-16) instead of 4.169.0: it already depends on `ws@8.23.1` through miniflare, so the `ws` override is removed. `npm audit` lists only `css-what` and `domutils` via `astro › svgo`, present on `main` too.
  - `src/data/chi/voci.yaml`, entry `gagliano-dev`: link changed to `https://run-off-at-the-mouth.me/` because the author made `.me` the only address; check-dist H1-6 would otherwise fail. Raised to the author.
  - Local measurement with `wrangler dev` on the real build: `/` 200, `/leggi` 307 → `/leggi/`, `/chi/` 200, `/non-esiste` 404, HSTS `max-age=31536000`, nosniff, Referrer-Policy, X-Frame-Options present.
  - Actions usage over 30 days up to 2026-12-29: `Test` 447 runs; sampled billable time 1 min (`test`) + ≈ 12 min (`visual`) per run, ≈ 5,600 min, ≈ 6,000 min with the other workflows. Free private allowance read as 2,000 min or "$12" (GitHub sources conflict): H1-13 stays the gate before H1-16.
