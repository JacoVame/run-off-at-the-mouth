# Phase spec: F4b · Site review, page by page

Status: DONE (5 steps; concept pages deferred until the first concept exists)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-02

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

## Step 3 · Article page — author decisions (2026-12-02)
| # | Point | Decision | Status |
|---|---|---|---|
| A1 | No way out after the article | (b) «Altri saggi» / «Ancora da «Il trucco sul tavolo»», up to 3 of the same group + (c) «← Tutti gli articoli» | DONE |
| A2 | Series not visible at the top | Label above the title («Saggio» / «Il trucco sul tavolo»), linking to its group on /leggi/ | DONE |
| A3 | Tags not shown | All tags at the end («Argomenti») | DONE |
| A4 | Update date only in the text | Optional `updatedAt` in the schema (must not precede `publishedAt`, build fails otherwise); shown as «· aggiornato il …». Riemann: 2026-12-02, from its kicker | DONE |
| A5 | No menu item active on articles | «Leggi» underlined (`aria-current="true"`) | DONE |
| A6 | Copy button on code blocks | Inline script only on pages with fenced code (essays unchanged: no extra script) | DONE |
| A7 | Narrow column on desktop | 775 px (~70%) with body text 1.12rem on article pages only, ≥62rem (72-75 chars per line). Right margin, option C: sticky quiet index (current section highlighted, `aria-current="location"`) + 120 px tessellation emblem filling from the centre with reading progress (static and complete with reduced motion). Desktop only, JS only. The essay's own inline index (`nav.e-toc`) is hidden on desktop, kept on mobile | DONE |

**Step 3 closed 2026-12-02.**

## Step 4 · Esplora — author decisions (2026-12-02)
| # | Point | Decision | Status |
|---|---|---|---|
| E1 | Lede with generated-text pattern and «voi» | Sentence 3: «Scrivendo, torno spesso sulle stesse idee da strade diverse. Questa mappa le mette in fila: cosa cita cosa, cosa somiglia a cosa, da dove partire.» | DONE |
| E2 | Measures flagged as meaningless | Below `MIN_NODES_FOR_METRICS` (6 nodes): no warning box, no PageRank/Ponte/Gruppo columns, no panel, uniform node size and colour; one line «le misure compaiono da 6 nodi in su». Everything returns automatically above the threshold | DONE |
| E3 | No authored relation | Author approved: `lo-stesso-fiume` → `il-vuoto-ha-un-brutto-carattere` (`cita`, explicit link in the text); `il-test-che-puo-fallire` → `il-terzo-mondo` (`analogo`, both discuss Popper; type chosen by the agent, open to change). Third candidate (mutation testing → Riemann via Lean) withdrawn: no such passage in the text (agent's earlier grep matched «boolean») | DONE (2 of 3) |
| E4 | Reading order ties alphabetical | Ties: oldest first, then id (`topoOrder` takes a comparator; test added) | DONE |
| E5 | Truncated map labels | Two balanced lines, no ellipsis up to 34 chars per line | DONE |
| E6 | Legend explains absent shapes | Below the threshold: what is on the map now + «ci saranno» for diamonds, size, colours | DONE |
| E7 | Panel «Prova» | Hidden with E2, returns above the threshold | DONE |

**Step 4 closed 2026-12-02.**

## Step 5 · 404 — author decisions (2026-12-02)
| # | Point | Decision | Status |
|---|---|---|---|
| N1 | «Torna alla soglia» | «Torna all'inizio» + «Tutti gli articoli» + «La mappa» | DONE |
| N2 | Filler metaphor | Sentence 3: «Qui non c'è niente. Ma qualche pagina più in là, sì.» | DONE |
| N3 | No content | Latest 3 posts (same cards as the home) | DONE |
| N4 | «(ancora)» in the title | «Questa pagina non esiste» | DONE |

**Step 5 closed 2026-12-02. Review complete.** Concept pages (`/c/…`) not reviewed: none exists yet.

## Findings log (append-only, dated)
- 2026-12-02: `check-dist` footer attribution check updated from «Testi di Jacob Vame» to «© Jacob Vame» (F2). The feed keeps `<copyright>Testi di Jacob Vame …`.
- 2026-12-02: shared `PostCard` component for home and `/leggi/`; dates formatted in Europe/Rome.
- 2026-12-02: `check-dist` essay text now ends before `<p class="post-tags">` (page furniture, not author text). Without it the essay identity check failed on the new tag list, as it should.
- 2026-12-02: the next-reads block was first a `<nav>` and inherited the header's flex rules (5 px overflow at 390 px); it is a `<section>` now. Global `nav` rules are left as they are to avoid touching the essays' own `nav.e-toc`.
- 2026-12-02: A7 measurements, 1280 px viewport, real paragraphs > 300 chars: 585 px → 63-64 characters per line; 720 px → 75; 775 px → 83; 775 px with body text at 1.12rem → 72-75.
- 2026-12-02: two imported essays (Riemann, Il vuoto) have `h2` without ids; the margin script assigns ids at runtime (`s-<slug>`), text untouched. Only Il terzo mondo has its own inline index (an earlier claim that Riemann had one was wrong).
- 2026-12-02: global `nav` rules (header) also styled the next-reads block and the margin index when they were `<nav>`; both are now non-`nav` elements (`section`, `div role=navigation`). Global rules left untouched to protect the essays' `nav.e-toc`.
- 2026-12-02: `check-dist` allows exactly one extra script on essay pages, the one marked `data-reading-aside`.
