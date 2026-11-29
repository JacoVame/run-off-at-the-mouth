# Phase spec: F2b · Concept nodes (PROPOSED — awaiting author decision D-A)

Status: PROPOSED  ·  Roadmap: docs/ROADMAP.md  ·  Date opened: 2026-11-29

## Objective

Posts connect through shared concepts (people, ideas, theorems) so the map is non-trivial from the first articles, with minimal authoring burden.

## Model
- New content collection `concepts`: `slug`, `name`, `kind: person | idea | theorem | work`, `summary` (≤ 200 chars, optional). Written by the author. No concept is created by the agent.
- Post frontmatter gains `concepts: [slug, ...]` (post *about* concept). Referential integrity enforced at build time (unknown slug breaks the build, like `relates`).
- Optional concept↔concept relations `relates` with the same typed vocabulary; authored only.
- Graph becomes bipartite-plus: post–post (existing), post–concept (`about`, distance configurable), concept–concept (authored).
- PageRank/betweenness/Louvain computed on the full graph; the table shows post metrics and a second table shows concept metrics.
- Each concept gets a hub page `/c/<slug>/` listing the posts about it (server-rendered, no JS needed).

## Acceptance criteria

| # | Criterion | How to verify |
|---|---|---|
| F2b-1 | Unknown concept slug in a post fails the build | unit test + build with bad fixture |
| F2b-2 | Two posts sharing a concept are connected at graph distance 2 | unit test on `build.ts` fixture |
| F2b-3 | Concept hub page lists its posts without JS | Playwright, JS disabled |
| F2b-4 | Concept nodes visually distinct from posts, in 3 themes, no mobile overflow | screenshots |
| F2b-5 | Existing tests still pass; new distance constants documented in the "Come è calcolato" panel | `npm test`, page inspection |
| F2b-6 | Zero concepts/relations present that the author did not write | review of `src/content/concepts/` against author input |

## Constraints
- Distances for `about` and concept–concept edges are editorial assumptions, declared on the page.
- Depends on D-A (author chooses to adopt, and supplies the concept list and any concept–concept relations).

## Definition of Done gate
All criteria PASS with evidence. Gate owner: the author.

## Findings log
- 2026-11-29: spec proposed; not started.
