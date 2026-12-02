# Phase spec: F4b · Site review, page by page

Status: IN PROGRESS   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-02

## Objective (one sentence)
Review every page with the author, one step at a time, and apply only the decisions the author takes on structure, copy, header and footer.

## Method
One step per page or shared area. For each point the agent shows the current state (quoted copy, screenshot) and a proposal; the author decides. Copy is the author's: the agent proposes options, never publishes its own wording without approval. Every step ends with the gate commands and screenshots in the 3 themes at 1280 and 390 px (overflow 0).

## Step 1 · Header, footer, home — author decisions (2026-12-02)
| # | Point | Decision | Status |
|---|---|---|---|
| H1 | Three near-identical theme dots, selection only in a tooltip | One button that cycles the themes and names the active one (name hidden visually below 36rem, kept in `aria-label`) | DONE |
| H2 | Mobile nav wraps below the brand | Header on one row; the site name may wrap to two lines, never truncated | DONE |
| F1 | Motto shown twice on the home | Motto only in the footer, emphasised above the license line | DONE |
| F2 | Long license sentence on every page | `© Jacob Vame · CC BY-NC-ND 4.0 · niente tracciamento, niente cookie` | DONE |
| P1 | Home shows no article | Latest 5 posts, then «Tutti gli articoli (n)» and «La mappa delle idee» | DONE |
| P2 | Lede no longer describes the site (software articles) | Sentence 3 of 3 proposed: «Scrivo di numeri, suoni e programmi, e di quello che hanno in comune quando li si guarda abbastanza da vicino.» Also used in the default meta description | DONE |
| P3 | «Leggi» card contradicts the Leggi page order | Cards removed (superseded by P1) | DONE |
| P4 | Generic landing-page pattern | Kicker «Voli pindarici, con metodo» becomes the subtitle; no hover lift | DONE |
| P5 | Decoration on mobile | Option B of three mock-ups: 5.5rem emblem beside the title below 56rem; hero capped at 38rem on tablets. Desktop unchanged | DONE |

**Step 1 closed 2026-12-02.**

## Step 2 · Leggi — author decisions (2026-12-02)
| # | Point | Decision | Status |
|---|---|---|---|
| L1 | Same list as the home | Grouped by type: «Saggi», then «Il trucco sul tavolo». Membership comes from the existing series tag (`SERIES` in `src/lib/posts.ts`), no schema change | DONE |
| L2 | Lede explains the badges | Removed | DONE |
| L3 | Page title «Leggi» | «Tutti gli articoli» (menu keeps «Leggi») | DONE |
| L4 | Tags invisible | 3 tags per card on this page, series tag excluded | DONE |
| L5 | Menu does not show the current page | Active item underlined, `aria-current="page"`; site-wide | DONE |
| L6 | Narrow column on desktop | Kept for consistency | DONE (no change) |

**Step 2 closed 2026-12-02.**

## Findings log (append-only, dated)
- 2026-12-02: `check-dist` footer attribution check updated from «Testi di Jacob Vame» to «© Jacob Vame» (F2). The feed keeps `<copyright>Testi di Jacob Vame …`.
- 2026-12-02: shared `PostCard` component for home and `/leggi/`; dates formatted in Europe/Rome.
