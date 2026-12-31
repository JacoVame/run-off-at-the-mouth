# Phase spec: F2b · Concept nodes

Status: IMPLEMENTED, awaiting the author's real concepts (approved by the author 2026-11-29, "nodi concetto sì")  ·  Roadmap: docs/ROADMAP.md  ·  Date opened: 2026-11-29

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

| # | Criterion | How to verify | Result | Evidence |
|---|---|---|---|---|
| F2b-1 | Unknown concept slug in a post (or in a concept relation) fails the build | unit test + build with bad fixture | PASS | `tests/edges.test.ts`; build error `[concetti] "zz-demo-c" parla di "zz-demo-NONESISTE"...` |
| F2b-2 | Two posts sharing a concept are at graph distance 2 × `ABOUT_DISTANCE`, with no written relation | unit test; UI path | PASS | unit test; UI showed "2 passi, distanza 3" |
| F2b-3 | Concept hub page and post "Parla di" work without JS | Playwright, JS disabled | PASS | hub lists posts and concept relations; post lists concepts |
| F2b-4 | Concept nodes visually distinct (diamond), 3 themes, no mobile overflow, labels not clipped | screenshots | PASS | viola, corallo, ambra screenshots 2026-11-29; mobile overflow false |
| F2b-5 | Existing tests pass; new constants documented on the page | `npm test`; page | PASS | 14/14 tests; `parla di` distance in "Come è calcolato" |
| F2b-6 | Zero concepts/relations that the author did not write | inspect `src/content/concepts/` | PASS (vacuous) | only the `_esempio-di-concetto.md` template exists, excluded from the build; demo fixtures were removed |
| F2b-7 | A concept no published post is about has no page, no node and no relation; it appears with the first such post. A wrong slug still fails the build, also in a hidden concept | unit tests; build with `PUBLISH_AS_OF` before the post's day; today's build unchanged | PASS | `tests/edges.test.ts` (2 tests); as of 2026-12-30: no `/c/` page, no `/c/` link in Esplora, three build log lines; as of 2026-12-31 `dist/` identical to before, `diff -r` |

## Constraints
- Distances for `about` and concept–concept edges are editorial assumptions, declared on the page.
- Depends on D-A (author chooses to adopt, and supplies the concept list and any concept–concept relations).

## Definition of Done gate
All criteria PASS with evidence. Gate owner: the author.

## Findings log
- 2026-11-29: spec proposed; not started.
- 2026-11-29: implemented. Template files (`_*.md`) are NOT ignored by the glob loader by default (the concept template was published as `/c/_esempio-di-concetto/`); both collections now use `['**/*.md', '!**/_*']`. The earlier assumption that the loader skipped `_` files was wrong; the post template had only been hidden by `draft: true`.
- 2026-11-29: SVG text near the right edge was clipped by the viewBox; labels now lean inward near edges and titles over 28 characters are shortened (full title in the tooltip).
- 2026-11-29: with zero concepts Astro logs a harmless warning ("collection concepts does not exist or is empty").
- 2026-12-31: concepts without published posts are hidden (F2b-7), asked by the author. Until then a scheduled or draft essay left its concepts online on their own, with the page saying that no published post was about them. In dev, drafts count as visible posts, so a concept shows as soon as a draft names it.
