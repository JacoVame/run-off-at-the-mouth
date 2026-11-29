# Phase spec: F2 · Relazioni (retroactive)

Status: IN PROGRESS (code complete, content-dependent criteria open)  ·  Roadmap: docs/ROADMAP.md  ·  Date opened: 2026-11-29

> Retroactive: written after the implementation (commit 73a9f9e). It records what was built and verified, and what was not.

## Objective

`/esplora` shows how published posts relate to each other, using documented, deterministic algorithms, and stays fully usable without JavaScript.

## Scope
In: graph from `relates` frontmatter plus tag-derived weak edges; PageRank, betweenness, Louvain, seeded ForceAtlas2 layout; Kahn reading order; Gulpease; client-side Dijkstra and spreading activation; table + relation list; "Come è calcolato" panel.
Out: AI-based features; concept nodes (needs author input, decision D-A); comments/reactions (F3); search (F4).

## Acceptance criteria

| # | Criterion | How to verify | Result | Evidence |
|---|---|---|---|---|
| F2-1 | Metrics and layout are deterministic | build twice, compare `/esplora/index.html` | PASS (manual, 2026-11-29) | seeded PRNG in `src/lib/graph/config.ts` |
| F2-2 | Dijkstra equals independent oracle; activation/Kahn/Adamic-Adar behave as specified | `npm test` | PASS 9/9 | `tests/algo.test.ts` |
| F2-3 | Every post reachable without JS | Playwright with `java_script_enabled=False` | PASS | table + relation list are server-rendered |
| F2-4 | Prerequisite cycle fails the build | `topoOrder` test + throw in `build.ts` | PASS (unit) | `tests/algo.test.ts` |
| F2-5 | Methods, parameters and limits visible to readers | inspect page | PASS | `<details>` in `esplora/index.astro` |
| F2-6 | Verified with ≥ 6 real, author-written, linked posts | build + screenshots | NOT-VERIFIED | only 7 throw-away demo posts used |
| F2-7 | Mobile performance with real N | Lighthouse mobile on `/esplora/` | NOT-VERIFIED | 100/100 measured only with 0 posts |

## Constraints
- Relation distances in `src/lib/graph/config.ts` are editorial assumptions, shown to readers; changing them is a decision, not a refactor.
- Metrics are flagged as not meaningful below `MIN_NODES_FOR_METRICS` (6).
- Never create relations or concept nodes the author did not write.

## Definition of Done gate
F2-6 and F2-7 PASS, or tagged NOT-DONE in the roadmap.

## Findings log
- 2026-11-29: SVG `fill="var(--x)"` presentation attributes do not resolve CSS variables → use `style`.
- 2026-11-29: Astro scoped CSS appends the component attribute to every compound selector, so a `.js` ancestor on `<html>` never matches → use `:global(.js)`.
- 2026-11-29: `--s1..3` exist only inside the theme switcher swatches; global tokens are `--face1..3`.
