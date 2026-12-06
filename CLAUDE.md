# Working rules for agent sessions (spec-driven)

Project: "Run off at the mouth" — personal, non-profit, divulgative site at www.gagliano.dev. Astro 7 static site on GitHub Pages.

1. **Start from `docs/ROADMAP.md`.** Work on exactly one phase per session, following its spec in `docs/spec/`. If no spec exists, copy `docs/spec/_TEMPLATE.md` and have the author approve it before coding.
2. **Acceptance criteria are binary and carry evidence** (command output, measurement, link). Never mark DONE without evidence. A criterion that is not met or not verified stays `NOT-DONE` in the roadmap; do not delete or soften it.
3. **Never fabricate** content, relations, concept nodes, metrics or sources. If data is missing, stop and ask the author. Editorial, structural and scope decisions belong to the author.
4. **Language:** agent-facing files (specs, code comments, prompts) in English; human-facing text (site copy, ROADMAP, explanations) in Italian.
5. **Findings are append-only and dated** (the "reperti" method): add, never rewrite history.
6. **Before pushing:** `npm test`, `node scripts/check-contrast.mjs`, `npx astro build`, `node scripts/check-dist.mjs`, `npm run test:visual` (after an intended visual change, refresh the references on CI with the manual workflow *Update visual references* on your branch: local references do not match the runner's font rendering). Never force-push; if the remote is ahead, fetch and rebase.
7. **Verify visually** (headless Chrome screenshots in the 3 themes) for any UI change; check mobile overflow.
8. Keep claims about the world (prices, tool versions, rules) tied to a source retrieved in the session.
9. **GSD** (`get-shit-done-cc`, pinned 1.42.3) is the execution loop. `.claude/` is gitignored and generated per environment with `scripts/install-gsd.sh` (or `Install-Gsd.ps1`). `.planning/` owns operational state once initialised; `docs/ROADMAP.md` owns milestones, author decisions and findings. See `docs/GSD.md`. Do not commit `.claude/`.
10. **Session roles.** Article sessions manage content only. Code, structure, measurements, tests and CI belong to the engineering session. The author follows every review personally. Never leave a branch dangling: merge to `main` (or report why not) so any session can resume from `main` without losing work.
