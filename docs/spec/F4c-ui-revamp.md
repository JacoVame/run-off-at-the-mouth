# Phase spec: F4c · UI/UX revamp, direction C «Tassellazione viva»

Status: APPROVED 2026-12-06 (criteria F4c-1…24); in progress: F4c-b (F4c-a merged)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-06

## Objective (one sentence)
Rebuild home, reading page and Esplora around the site's own identity (the isometric cube tessellation), with 3D cubes, deliberate motion and paged reading, without giving up the three themes, zero tracking, contrast and accessibility.

## Context
- Author's verdict on the current UI (2026-12-06): a typical blog/news list, nothing out of the ordinary, no animation, no transitions; «colori ed esagoni a parte non suona né professionale né moderno».
- Three author mock-ups were analysed (A Partitura, B Quaderno a quadretti, C Linea critica: home only, own palettes, Google Fonts, rewritten article descriptions). Three directions were then drawn on the canvas «Run off at the mouth · Direzioni UI» (claude.ai artifact QsGthwriNqtiQ1ULPCL4CR). **The author chose C, «Tassellazione viva»** (home: articles as cubes of the tessellation; reading: the cube becomes the header).
- Fixed by the author: the three themes; cubes and tessellation as identity; serif for reading; zero tracking; contrast and accessibility as hard limits (`check-contrast`, Lighthouse). The global JS budget of F1-5 is **lifted for this phase**, replaced by per-page budgets (below), on a dedicated branch.

## Author requirements (2026-12-06, verbatim intent, numbered as given)
| # | Requirement | Engineering reading |
|---|---|---|
| R1 | Home: tessellation cubes in real 3D; clicking a cube changes the perspective/view for each article | CSS 3D (`preserve-3d`, six faces per article cube) is enough; no WebGL. Each article cube gets its own camera angle; click = camera move + select. Decor cubes stay 2D (cost) |
| R2 | Home: the abstract card must not change look (distracting); an animation starts on click and ends in ≤ 2 s | One card, fixed styling; content swap animated (≤ 2000 ms total, measured) |
| R3 | Home: footer phrase with «…» at start and end, right-aligned | «…più potenti del continuo…», right-aligned |
| R4 | Home: «Tutti i cubi» paged invisibly; beyond 6 articles an arrow leads to the next page; no lists, no scroll | 6 cubes per page, arrow controls; semantically still a list for assistive tech; without JS, all items render |
| R5 | Reading: the page is built as an aggregation of hexagons with texture and colours slowly fading into the theme background | Generated background (build-time SVG or canvas), theme-aware, fading to `--bg`; text contrast measured on the darkest/lightest point under text |
| R6 | Reading: no scroll; content fixed; each section laid out as pages without scrollbars. Vertical wheel/swipe: elegant transition to next/previous section. Horizontal: book-like page turn to next/previous page | Paged reader (see Risks R6). Sections split into viewport-sized pages at runtime; vertical = section, horizontal = page |
| R7 | Reading: the cube next to the title in 3D, slow constant rotation on 3 axes, plus a vibration-like animation along its whole perimeter | CSS 3D rotation + animated edge stroke; must be pausable (WCAG 2.2.2) |
| R1b | Home (2026-12-06, second round): the 3D scene comes before the selected-article card; beside title and subtitle at medium/large widths, below them on small screens; the card follows the scene | Layout order: title block, scene, card |
| R1c | Home: watermark cubes in the scene, empty slots filled as each new article is published | Ghost cubes = fixed number of slots minus published posts |
| R6b | Reading: the header stays on one row at every width; on small screens the options (movimento, audio, muto, tema) live in a dedicated pop-up menu | No wrap; menu button with `aria-expanded` |
| R6c | Reading: the horizontal page turn must feel soft, like leafing through a book (the first mock-up was too rigid) | Curved turn with shading, ≈ 1.1 s, eased |
| X7 | Esplora: keep the persistence and steps sliders of the spreading activation | Same levers as today; above the metrics threshold (E7) |
| R8 | Audio in home and reading, with pause/mute; music in a later phase | One audio control in the header (play/pause, mute), off until the reader presses play; preference remembered locally |
| E | Esplora with the same intents | Author kept all six proposals X1–X6 (below) |

## Esplora requirements (author kept all, 2026-12-06)
| # | Requirement |
|---|---|
| X1 | The map becomes the tessellation in 3D: each node (article, later concept) is a cube placed on the isometric lattice at the position computed by the layout; relations are light paths along cube edges; the view can rotate |
| X2 | Click on a cube: the view flies to it; neighbours rise in proportion to the existing spreading activation, others sink and fade. Shortest path: pick two cubes, a light walks the path cube by cube |
| X3 | Above the metrics threshold (6 nodes): cube height = PageRank, top-face colour = Louvain group, a vibrating edge marks bridge nodes (betweenness) |
| X4 | No scroll: Esplora is a full-viewport stage; reading order, relations and method become panels turned like the reader's pages |
| X5 | An equivalent list always in the DOM; arrow keys move from a cube to its neighbours |
| X6 | CSS 3D while the node count allows it; a WebGL library is decided only when that limit is reached |

Home and Esplora must stay distinct: home is the showcase in time, Esplora is the space of relations.

## Author decisions (2026-12-06)
| # | Decision |
|---|---|
| D1 | **Pages only** (no «lettura continua» switch). Continuous layout only where accessibility forces it: without JS, and at 200% zoom / 320 CSS px reflow. With reduced motion the pages stay, turns are instant |
| D2 | One «movimento» control in the header stops every continuous animation; off by default when `prefers-reduced-motion: reduce` |
| D3 | Audio starts only when the reader presses play; play/pause and mute in the header; the choice is remembered in the browser (no tracking) |
| D4 | Remotion out of F4c |
| D5 | Fraunces accepted, self-hosted |
| D6 | Per-page JS budgets below, with **40 KB gzip as the ceiling for any page** (Esplora included) |

## Risks (kept for the record)
- **R6 paged reading is the highest-risk item.** Findings the author must weigh:
  1. Sections longer than one screen cannot be shown «without scrollbar» unless split into pages; page breaks depend on viewport, font size and zoom, so pagination is computed at runtime and recomputed on resize and zoom.
  2. Accessibility limits fixed by the author: reflow at 320 CSS px and 200% text zoom must still work; keyboard (arrows, PageUp/PageDown, Home/End), screen readers (the whole text stays in the DOM, pages are a visual layer), find-in-page, text selection, anchors and print.
  3. Wheel/trackpad inertia can fire several turns for one gesture: gestures must be debounced (one turn per gesture).
  4. Horizontal swipe at the screen edge collides with the browser's back/forward gesture on phones.
  5. Wide figures (Riemann's SVG charts, tables, code) need a rule: a figure never splits across pages.
  - Decision D1: pages only; see the decision table.
- **R7 and the home cubes: continuous motion longer than 5 s next to other content** falls under WCAG 2.2.2 Pause, Stop, Hide (Level A), which asks for a mechanism to pause/stop/hide it; one mechanism for all moving elements is acceptable ([W3C Understanding 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide)). Decision D2: one «movimento» control.
- **R8 audio: autoplay is not possible.** Chrome may block playback until a user click or tap, and a Web Audio context created before a gesture starts suspended ([Chrome autoplay policy](https://developer.chrome.com/blog/autoplay)). Audio that plays automatically for more than 3 s needs a pause/stop or independent volume control (WCAG 1.4.2, [W3C Understanding 1.4.2](https://www.w3.org/WAI/WCAG21/Understanding/audio-control.html)). Decision D3: audio only on play. Music itself is a later phase.
- **Remotion** is a video composition tool; its Player embeds a composition as a React component, rendering to MP4 is separate ([remotion.dev/docs/player](https://remotion.dev/docs/player/)). Decision D4: not used in F4c.
- **Page transitions** (home cube → article header): cross-document View Transitions with `@view-transition { navigation: auto; }` on both pages, plain navigation where unsupported ([Chrome for Developers](https://developer.chrome.com/docs/web-platform/view-transitions/cross-document)). Browser support figures in the retrieved sources disagree (Firefox «not supported» vs 147; Safari 18.2 vs 26.2): re-verify before implementation.
- **Fonts**: the canvas uses Google Fonts (Fraunces, Source Serif 4, JetBrains Mono); production self-hosts them (zero third-party calls). Fraunces is new to the site: accepted (D5).

## Budgets (replace F1-5 for this phase; decision D6, ceiling 40 KB gzip per page)
| Page | JS (gzip) | Notes |
|---|---|---|
| Home | ≤ 25 KB | 3D cubes, card animation, paging, audio control |
| Reading | ≤ 35 KB | paged reader, gestures, 3D cube, margin, audio control |
| Esplora | ≤ 40 KB | 3D stage, camera, activation, path, panels |
| Any page, no JS | fully readable | continuous layout, all content present |

## Acceptance criteria (draft, binary; to be approved by the author)
| # | Criterion | How to verify |
|---|---|---|
| F4c-1 | Article cubes render in 3D in the three themes; clicking a cube moves the view and selects it; keyboard (Tab + Enter) does the same | Playwright: click and keyboard per cube, screenshots 3 themes |
| F4c-2 | Abstract card keeps its styling; the change animation completes in ≤ 2000 ms | Playwright: `getAnimations()` total duration ≤ 2000 ms; computed styles equal before/after |
| F4c-3 | Footer shows «…più potenti del continuo…», right-aligned, on every page | `check-dist` text check + screenshot |
| F4c-4 | «Tutti i cubi» shows at most 6 per page with next/previous arrows; no scrollbar; screen readers get the full list; no JS shows all | Playwright with 7+ fixture posts; axe; JS-disabled run |
| F4c-5 | Reading background: hexagon aggregation fading into `--bg`; body text contrast ≥ 4.5:1 at every sampled point under text | Contrast sampled on screenshots under text boxes, 3 themes |
| F4c-6 | Paged reading: no scrollbar; one wheel/swipe gesture = exactly one turn; vertical = section, horizontal = page; keyboard equivalents | Playwright gesture simulation; count turns per gesture |
| F4c-7 | Paged reading falls back to continuous only without JS and at 200% zoom / 320 CSS px; with reduced motion pages stay and turns are instant | Playwright per condition |
| F4c-8 | No figure, table or code block is split across pages | Fixture essays (Riemann, Il vuoto, LINQ): bounding boxes inside one page |
| F4c-9 | Header cube rotates on 3 axes with perimeter vibration; stops with the motion control and with reduced motion | Playwright: `getAnimations()` paused/absent |
| F4c-10 | Audio control (play/pause, mute) in header; nothing plays before a user press; preference persists | Playwright: no `play()` before click |
| F4c-11 | Lighthouse accessibility ≥ 95 and contrast check green on home, reading, Esplora | Lighthouse + `check-contrast` |
| F4c-12 | Per-page JS budgets (D6) respected | build output measured |
| F4c-13 | Visual regression: reference screenshots per page × theme × width in CI | CI job green |
| F4c-14 | Esplora nodes are 3D cubes on the lattice at the layout positions; relations drawn along edges; the view rotates (X1) | Playwright screenshots 3 themes; node count = graph node count |
| F4c-15 | Click/Enter on a cube: view moves to it; neighbour heights follow the spreading-activation values (monotonic); shortest path between two picked cubes is lit in order (X2) | Playwright: compare heights with `spreadActivation` output; path order equals `dijkstra` |
| F4c-16 | Below 6 nodes no metric encoding; at ≥ 6, height = PageRank, top colour = group, bridge edge animated (X3) | build with fixture graphs of 5 and 6+ nodes |
| F4c-17 | Esplora has no page scroll; panels turn like the reader (X4) | Playwright: `scrollHeight == innerHeight`; panel turns |
| F4c-18 | Equivalent list in DOM; arrow keys move focus to neighbours (X5) | axe + keyboard test |
| F4c-20 | Home order: title block → 3D scene → card at all widths; scene beside the title at ≥ 56rem, below it under (R1b) | Playwright bounding boxes at 390, 820, 1280 px |
| F4c-21 | Watermark cubes: (slots − published posts) ghost cubes, never interactive, hidden from assistive tech (R1c) | DOM count with fixture of 5 and 7 posts |
| F4c-22 | Reading header is one row at 320–1600 px; below 47.5rem the options are in a menu that opens and closes with mouse and keyboard (R6b) | Playwright: header height constant; menu toggle |
| F4c-23 | Horizontal turn: duration 1.0–1.3 s, eased (no linear), with a shading layer; no abrupt jump in intermediate frames (R6c) | `getAnimations()` timing; frame captures at 25/50/75% |
| F4c-24 | Esplora sliders for persistence and steps change the cube heights accordingly (X7) | Playwright: heights vs `spreadActivation` for two slider values |
| F4c-25 | Reading hex background spans the whole viewport and fades vertically from 80% (top) to 20% (bottom) of its base intensity, never to zero; text ≥ 4.5:1 (R5b, amends F4c-5) | mask stops read from computed style; contrast sampling as F4c-5 at 1280 and 390 px |
| F4c-26 | Page turn is a curl: the page bends along a curved fold that crosses it; with pointer drag the fold follows the pointer, release past half turns, otherwise it springs back; wheel and keys play the whole curl in 1.0–1.3 s (R6d, amends F4c-23) | Playwright: fold position tracks the pointer; release < 50% restores the page, > 50% turns it; timing as F4c-23 |
| F4c-27 | Esplora floor is a curved 9×9 relief mesh (hills and valleys) without visible borders, fading at the edge; each cube's base is one mesh quad and the cube extrudes upward from that quad's height; links are curves that follow the mesh surface, authored links bright, tag links faint (X1b, amends F4c-14) | Playwright: base corners equal the quad corners; link stroke opacity authored > tag |
| F4c-28 | Esplora view rotates only with buttons; zoom with buttons and, on desktop, with the mouse wheel, within bounds (X6b) | Playwright: scale changes with buttons and wheel, clamped |
| F4c-29 | The sliders panel can be dragged anywhere inside the stage with mouse, touch and keyboard, and never leaves it (X7b) | Playwright: drag moves the panel; position clamped to the stage |
| F4c-30 | Below 980 px Esplora is readable and navigable: panels open on request over the map, every text readable without page scroll and without overflow (X4b) | Playwright at 390 and 820 px: no overflow, panel text visible, `scrollHeight == innerHeight` |
| F4c-19 | Movimento control stops all continuous animations; audio silent until play; both preferences persist (D2, D3) | Playwright: `getAnimations()`; no `play()` before click |
| F4c-31 | After a page change, if a track position is saved, the audio button reads «Audio: riprendi»; one press resumes from that position (not from 0); nothing plays before the press (F4c-e, D3) | Playwright on the audio fixture: saved position > 0, 0 `play()` calls on load, playback resumes at ≥ the saved point |
| F4c-32 | With a track configured, the audio control is on every page type (home, article, Esplora, Leggi, 404); with no track, no page in `dist` carries it and no test track reaches a build (F4c-e) | Playwright on the fixture (5 page types); `check-dist` rule 7 |
| F4c-33 | With the audio control visible the header stays on one row from 320 to 1600 px, without horizontal overflow; below 47.5rem the audio buttons sit in «Opzioni» and work from there (F4c-e, R6b) | Playwright on the fixture, home and article, every 80 px |
| F4c-34 | Flick to turn: a fast swipe turns the page even below half; a fast swipe back cancels even past half; a held drag keeps the half-page rule (author 2026-12-07) | Playwright touch: 25% in 120 ms turns, 25% in 900 ms returns, past half then fast back returns |
| F4c-35 | Tables whose header row starts with an empty corner get row headers (`<th scope="row">`) and `scope="col"`; same look; no axe table-header violation (author 2026-12-07) | unit test of the rehype plugin; Playwright axe `td-has-header` on «Lo stesso fiume»; computed style unchanged |
| F4c-36 | Pinch zoom on the Esplora map: two fingers zoom towards their midpoint within 0.55–2.8; a pinch never selects a cube, never rotates, and the browser does not zoom the page (author 2026-12-07) | Playwright with CDP touch: ×2 spread → ×2 zoom, clamps, no selection, `visualViewport.scale == 1` |
| F4c-37 | The levers panel position is remembered in the browser across visits, as a fraction of the free space, and stays inside the stage at another window size (author 2026-12-07) | Playwright: drag, reload (same position ±2 px), larger window (same fraction ±0.02, inside) |
| F4c-38 | Home, article view: on the dark themes the walls of the unselected columns reach ≥ 1.5:1 against the page background (were 1.12–1.25); ambra unchanged (author 2026-12-07) | Playwright: rendered colours through a canvas, every unselected wall, 3 themes; fails with the old base |
| F4c-39 | Esplora below 980 px: the sheet covers at most the lower half of the stage (never less than 12rem) and the chosen cube stays in the uncovered map (author 2026-12-07) | Playwright at 390×844, 360×640, 768×1024 |
| F4c-40 | Esplora on desktop: the legend fades out while a cube or a path is chosen and comes back with the overall view; it stays in the accessibility tree (author 2026-12-07) | Playwright: opacity 1 → 0 → 1 for a cube and for a path |
| F4c-41 | On an emulated phone (Pixel 7 profile, CDP CPU throttling ×6) every 3D scene keeps ≥ 45 fps (rAF intervals over 2 s): home camera flight and drift, Esplora camera flight and rest, title cube (author 2026-12-07; «45%» read as 45 fps) | Playwright `fps.spec.ts`, in CI |
| F4c-42 | Home, article view, ambra: the unselected walls darken to ≥ 1.5:1 against the background (were 1.26) and stay lighter than the selected column's (author 2026-12-07) | Playwright: same check as F4c-38, now on all 3 themes |

## Second revision (author 2026-12-07) — APPROVED by the author on 2026-12-07
Requests after the merge of PR #27, with the author's answers to the follow-up questions. Nothing here is implemented
before the author approves these criteria. Order = execution order; one PR per block.

Findings behind the requests (measured 2026-12-07 on main 48cb57c):
- Every `input` on a lever calls `showPanel()` without `quiet`: below 980 px it opens the reading sheet, above it replays
  the page-turn animation. The levers only enter `spreadActivation` when a cube is selected, and never touch the links,
  so at rest they have no visible effect.
- The closed levers panel is 349×71 px at 412 px wide.
- Esplora panels turn with a plain `rotateY`; the article reader uses the curl (F4c-26), whose code lives inline in
  `src/pages/p/[...slug].astro`.
- The home scene is CSS 3D (flat 7×7 grid); Esplora is the SVG engine (9×9 relief mesh, fading, shaded). The hexagon
  background (`Tessellation`) is only on article pages; `/leggi/` is a plain list.

Superseded decisions (recorded, not deleted): F4c-28 «rotation only with buttons» and F4c-36 «a pinch never rotates»
give way to free rotation by gesture (G2). F4c-16 «below 6 nodes, equal heights at rest»: with L2 the levers act at
rest from a start cube (the most recent article), so heights at rest follow the activation; PageRank/group still encode
nothing below 6 nodes.

### Block L — Esplora levers and panels
| # | Criterion | Verification |
|---|---|---|
| F4c-43 | Using a lever (pointer, touch, keyboard) never opens the sheet, never turns a page and never selects a cube | Playwright desktop + Pixel 7: sheet state, running animations, selection unchanged after slider input |
| F4c-44 | The levers always act: cube heights and link width/brightness follow the spreading activation; with no selection it starts from the start cube (the most recent article, by publication date; author 2026-12-07), marked in the scene | Playwright: heights and link styles change with persistence/steps, with and without a selection, in activation order |
| F4c-45 | Closed, the levers panel is a circle (diameter ≥ 44 px, ≤ 56 px) with an icon and an accessible name; click/tap/Enter opens it; its position is still remembered (F4c-37) | Playwright: size, role/name, open by mouse/touch/keyboard, axe |
| F4c-46 | Esplora panels turn with the article curl (same module, 1.0–1.3 s, drag-follow); Movimento off → no animation | Playwright: same WAAPI timing as the reader; the curl code exists once in the source |

### Block G — one 3D engine and free camera
| # | Criterion | Verification |
|---|---|---|
| F4c-47 | Floor mesh, lighting, camera and cube drawing live in one module used by Esplora (and by the home in block H); Esplora looks the same after the move | Esplora visual references unchanged within tolerance; unit tests of the module |
| F4c-48 | Gestures: one finger drags = pan; two fingers twist = rotate, two fingers vertical drag = tilt; pinch = zoom (kept); mouse middle-button drag = rotate/tilt; left drag on empty space = pan. No roll. Tilt clamped so the floor is always seen from above. A drag never selects a cube; a tap/click still does | Playwright (CDP touch, mouse buttons): camera az/tilt/pan change as specified, tilt within bounds, no selection after drags |
| F4c-49 | Every gesture has a non-drag alternative (buttons for rotate, tilt, pan and zoom; keyboard on the stage) | Playwright: same camera changes by buttons/keys; requirement source (WCAG 2.2 SC 2.5.7) to be retrieved in the session before implementation |
| F4c-50 | F4c-41 still holds, and a 2 s continuous drag on an emulated phone keeps ≥ 45 fps at CPU ×6 | fps.spec.ts extended |

### Block H — home on the engine
| # | Criterion | Verification |
|---|---|---|
| F4c-51 | The home scene uses the engine: same relief mesh, lighting and surroundings as Esplora; article cubes of the same geometry, top colour by level; no links; the watermark slots stay as ghost cubes; same gestures (G) | Playwright: shared module loaded, floor paths present, ghosts = 49 − posts, gestures; F4c-1/2/4/20/21/38/42 re-verified |

### Block R — Leggi
| # | Criterion | Verification |
|---|---|---|
| F4c-52 | `/leggi/` shows the hexagon background, in the 3 themes, with text ≥ 4.5:1 | contrast measured on the rendered page |
| F4c-53 | Four mock-up sheets (shelf in the scene; 3D carousel; notebook with the curl; wireframe sphere with cubes evenly spread inside, a 2D card over part of the scene) shown to the author; the author picks one | author decision, recorded |
| F4c-54 | The chosen design: no page scroll at 1280×800 and 390×844 unless the content does not fit; every article reachable without JS and by keyboard; axe clean | criteria refined after F4c-53 |

### Then
Close F4c (all criteria DONE), retry the F1c-9 source, write the F4 (search, OG image, colophon) spec.

## Proposed sub-phases (one branch, PR per sub-phase)
1. F4c-a Foundations: self-hosted fonts, motion and audio controls, theme tokens for 3D faces, visual regression in CI.
2. F4c-b Home (R1–R4).
3. F4c-c Reading (R5–R7), paged reader with fallbacks.
4. F4c-d Esplora (X1–X6).
5. F4c-e Audio player wiring (R8); music in a later phase.

## Out of scope
Music content; online editing/publishing with an admin account (separate phase: static hosting has no server); Remotion video covers (D4); changes to article texts.

## Findings log (append-only, dated)
- 2026-12-06: author mock-ups rewrite article descriptions («Storia un po' comica…» for «goliardica»); the canvas and any implementation use the published frontmatter text.
- 2026-12-06: sources for autoplay, WCAG 2.2.2/1.4.2, Remotion Player and cross-document View Transitions were retrieved via web search snippets in the session (pages not opened in full); re-verify the browser support figures before F4c-c.
- 2026-12-06: author decisions D1–D6 and Esplora X1–X6 recorded. D1 «pages only»: the WCAG reflow/zoom fallback remains, because contrast and accessibility were fixed as hard limits by the author. D6 «40 KB» read as the ceiling for every page.
- 2026-12-06: second round of author requests before approving the criteria (R1b, R1c, R6b, R6c, X7). X7 restores a feature already on the site (sliders) that the first Esplora mock-up had dropped.
- 2026-12-06: criteria approved by the author. Author note at approval: «tutta la parte 3D è da rivedere/migliorare»: the canvas 3D (home cubes, reading cube, Esplora scene) is a sketch, not a reference; it gets its own design pass at the start of F4c-b, before any 3D code.
- 2026-12-06: F4c-a implemented:
  - Fraunces self-hosted (`@fontsource-variable/fraunces` 5.3.1) as `--display` for h1–h3 and the brand.
  - 3D tokens `--cube-side`, `--cube-side2`, `--cube-ghost`, `--cube-floor` per theme.
  - Header controls (`SiteControls.astro`) stay on one row; below 36rem they move into an «Opzioni» pop-up (icon only below 26rem), which closes on Escape and on an outside click.
  - Motion switch: `data-motion` set before paint, off by default with reduced motion, stored in localStorage; when off, every animation completes at once and transitions are instant.
  - Audio control (`AudioControl.astro`) renders nothing until `AUDIO_TRACK` is set. Tested with a temporary silent track, not committed: 0 `play()` calls before the click, play/pause and mute work, mute is remembered.
  - Visual regression: `@playwright/test` 1.63.0 (same version as the preinstalled browser), 36 references (6 pages × 3 themes × 390/1280 px, above the fold), CI job `visual`.
  - Trade-off: any content change visible above the fold (a new post on the home page) needs refreshed references.
- 2026-12-06: Astro 7's `astro preview` keeps a lock and refuses a second server; the Playwright web server uses `--ignore-lock`.
- 2026-12-06: first CI run of `visual` failed on 25 of 36 references, with 4–5% of pixels different (mostly text at 390 px and the essay page). The references had been generated in the agent's container; font rasterisation differs from the GitHub runner, so this is an environment difference, not a regression. Fix: the manual workflow `Update visual references` (`visual-refs.yml`) regenerates the references on the runner and commits them to a non-main branch. References are now always produced by CI.
- 2026-12-06: F4c-b design pass (canvas board C3, approved by the author with two choices: 1 «logo», 2 «griglia 7×7»). The scene is a lattice of article columns seen from the exact isometric angle (rotateX 54.7356°, rotateZ 45°): at rest every column wears the logo's three faces, so the scene reads as the 2D tessellation. Selecting a cube moves the camera (62°, per-article rotation, ×1.45) and switches the faces to data: height = reading minutes, top = level, left = rubric. 49 slots (7 × 7), filled in a spiral from the centre, oldest first; a 50th post fails the build with an explicit message, because how the lattice grows is the author's call.
- 2026-12-06: F4c-b implemented (`HomeScene.astro`, `src/lib/scene.ts`, home page, footer):
  - Article cubes draw 3 faces (top, left, right), not 6: at every camera angle used only those three are visible. The R1 «six faces» reading is superseded by the approved design.
  - Without JS the scene is decoration (`aria-hidden`, cubes not focusable); the «Tutti i cubi» list carries every post.
  - «Tutti i cubi» tiles are links to the articles. On canvas C3 a tile also selected the cube: not kept, a link that does not navigate is a worse pattern, and selection already has the cubes.
  - Off-page tiles are visually hidden but stay in the accessibility tree; a keyboard focus on one turns to its page.
  - Card swap: fade out 400 ms + fade in 600 ms = 1000 ms; instant with motion off.
  - In article view the floor drifts ±2.5° (9 s, alternate); it stops with the motion control.
  - Footer motto «…più potenti del continuo…», right-aligned on every page, checked by `check-dist`.
  - 7-post fixture: `POSTS_DIR` points the posts collection at `tests/fixtures/home-posts` (8 synthetic posts) for the Playwright project `dev-fixture` only. `astro dev` lists drafts, but the real drafts are only 1 (+1 ignored `_` file), so they were not enough.
  - Home JS measured at 2.43 KB gzip (budget 25 KB).
- 2026-12-06: test finding. Clicking the centre of a cube's bounding box can hit a taller neighbour once the camera has moved (the oldest, central article sits behind Riemann). The test clicks a point where the cube is actually visible, which every cube has; the camera is not changed.
- 2026-12-06: first CI run of F4c-b (6c9735b): all functional checks green on the runner (home and dev fixture included); only the 12 home and 404 screenshots differed, as expected (new home; the footer motto is above the fold on 404). References regenerated by CI in 4c33177.
- 2026-12-06: F4c-c design (canvas board C3-Lettura) approved by the author with three choices: 1 keep continuity (the title cube heads the article column), 2 the section rail disappears below 980 px but stays reachable on request («Indice» pop-up), 3 swipes starting within 24 px of a screen edge are ignored (system back/forward gestures).
- 2026-12-06: F4c-c, animation stack. The author pointed to the anime.js skill and allowed adding prerequisites. Not added: the turn is a same-document View Transition with CSS keyframes, the title cube is CSS keyframes, the rest is WAAPI; zero dependencies and the reading JS stays small. This follows the skill's own WAAPI-first guidance; anime.js remains available for F4c-d (Esplora) if the 3D stage needs timelines or scroll-linked scenes.
- 2026-12-06: F4c-c implemented (`TitleCube.astro`, reader in `src/pages/p/[...slug].astro`, paged block in `global.css`):
  - Pagination is CSS multi-column (`column-fill: auto`, one column per page) inside an overflow-hidden view, moved by `scrollLeft`; h2 and the closing block start a new page.
  - Paged mode only with JS, on screen, and when the viewport is at least 22.5em × 29.25em in the user's font size; smaller viewports (320 CSS px, 200% zoom, large text) keep the continuous column. No JS: continuous column, unchanged.
  - Gestures: wheel/trackpad gesture ends after 220 ms without events (inertia included) and turns once; touch swipe threshold 40 px, swipes starting within 24 px of a screen edge ignored; vertical = section, horizontal = page; keys arrows, PageUp/PageDown, Space, Home/End. Focus, find-in-page and hash navigation turn to the page that holds the target.
  - Turn: leaf peel 1.15 s, cubic-bezier(.45,.05,.25,1), rotateY to −118° with brightness down to 0.6, the page underneath brightens in; section change: slide out 0.35 s, in 0.75 s. Motion off, reduced motion or no View Transitions API: instant.
  - Figures taller than a page cannot avoid a break: the reader shrinks their plots down to 60% of the natural height; below that the figure scrolls inside (pre, tables and plots already did). Riemann at 390 px: the four-panel figure and the timeline scroll inside.
  - Below 54.5rem the title block repeats on every page, so it is compact: one meta line (date · level · minutes), the «aggiornato» date only in the continuous column.
  - Hexagon background opacity 0.2 → 0.15: at 0.2 the ambra rubric label measured 4.47:1 over a hexagon. Contrast is now sampled under body text, title, meta and rail at 1280 and 390 px.
  - Header at 320 px: the brand wrapped to three lines and grew the header by 15 px; smaller brand below 22.5rem, header height now 76 px from 320 to 1600 px.
  - Reading JS (inline reader + copy button): 5.4 KB gzip, budget 35 KB.
  - Known trade-off: on phones a code block taller than the remaining space moves whole to the next page, leaving a short page.
- 2026-12-06: F4c-22 failed on the CI runner (header 84 px at one width, 76 px elsewhere) while passing locally: the runner rasterises the brand wider and wraps it to three lines. Fix independent of font metrics: below 26rem the brand is 0.72rem with line-height 1.02, so even three lines (39.7 px) fit in the 40 px row set by the nav and the options button. Verified locally by forcing a three-line wrap: header stays 77 px.
- 2026-12-06: F4c-d design review on board C3-Esplora. Author decisions:
  - Floor: the 9×9 lattice becomes a curved mesh of the same size, borderless, fading at the edges; relief in height («Rilievo 3D»), so cubes start from different base heights. Cubes keep extruding upward; only their base is one mesh quad.
  - Links: curves that follow the mesh, shape and curvature left to the engineer; links the author wrote are lit, links derived from tags are faint.
  - Cube click and «Cammino» path: approved as on the board. Panels approved.
  - Rotation only with buttons; add zoom buttons and wheel zoom on desktop.
  - The sliders panel must be movable so it does not cover the map.
  - Below 980 px add the JS needed to make the page readable and navigable; the author confirmed that on a phone nothing under the map was readable.
  New criteria F4c-27…30.
- 2026-12-06: reading amendments requested during the F4c-d review (F4c-c follow-up):
  - Hex background: the author asked for max 80% opacity at the top and min 20% at the bottom. Measured with the hex layer at full viewport and no mask (side text, 1280 px): at absolute opacity 0.8 the minimum contrast is 1.93 (viola), 2.49 (corallo), 3.52 (ambra), so absolute values would break the 4.5:1 hard limit. The author chose the relative reading: the fade runs from 80% to 20% of the current intensity (0.15), over the whole page. Criterion F4c-25.
  - Page turn: improved but still far from a book; it must be a Kindle-like curl where the page bends while it moves. Author choice «segue il dito»: during a drag the fold follows the finger or mouse, release past half turns the page, otherwise it returns; wheel and keys play the whole animation (about 1.15 s). Criterion F4c-26.
- 2026-12-06: F4c-25/26 implemented. Hex layer `position: fixed; inset: 0` with mask `linear-gradient(rgb(0 0 0/.8), rgb(0 0 0/.2))` over base opacity 0.15. Curl: clone of `.reader-view` (ids stripped, inert, aria-hidden) clipped by `clip-path: polygon()` along a curved fold; back of the page = fold-reflected, foreshortened (0.7) polygon in SVG with cylinder gradient, blurred drop shadow and a shadow on the page underneath. Clock = WAAPI animation on the overlay (1150 ms, cubic-bezier(.45,.05,.25,1)), so timing is inspectable and the Movimento control finishes it. Drag: q = distance / page width; mouse only from the outer fifth (text selection elsewhere), touch anywhere; release at q > 0.5 turns.
- 2026-12-06: F4c-d implemented (`src/lib/graph/stage.ts`, `src/scripts/explore3d.ts`). One SVG redrawn per frame by a perspective projection; painter's order per cube, back faces culled by winding. Relief is a fixed sum of waves (decorative, declared on the page). Lattice snapping is nearest-free-cell in id order (deterministic). Mesh fades by a 4-norm distance so the fade follows the lattice. Wheel zoom keeps the point under the cursor fixed. Server-rendered table, relations, concepts and method are moved into the panels (no duplicates); an sr-only equivalent list stays in the DOM. Fixture posts carry synthetic `relates` (a chain) so the 6+ node test has a non-zero betweenness bridge.
- 2026-12-06: CI findings on F4c-d: (1) the default bottom-left levers position covered a real cube (Riemann); home moved to top-left. (2) after networkidle, font loading resizes the toolbar and redraws the stage, so a click aimed at a cube could land elsewhere; tests wait for fonts and for cube positions stable over 4 frames.
- 2026-12-06: F4c-e started. Author decisions: (1) wiring only: production keeps no track and no visible control; tests run with a test track switched on by `AUDIO_FIXTURE=1` (Playwright dev-fixture server only), whose bytes (30 s of silent 8 kHz WAV) are generated by the test and served through `page.route`, so no audio file is committed or published; (2) across page changes the button offers «riprendi» and one press resumes from the saved point (never automatic, D3); (3) the control is on every page; (4) the browser remembers mute and the position in the track (localStorage `audio-muted`, `audio-pos` = {src, t}; no tracking). New criteria F4c-31…33.
- 2026-12-06: F4c-e implemented. `AUDIO_TRACK` is the fixture track only when `AUDIO_FIXTURE=1`, else null. The control saves the position at most once a second while playing, on pause and on `pagehide`; a saved position for another `src` is ignored. Before metadata, setting `currentTime` sets the default start position; it is re-applied once on `loadedmetadata`. Inline script 2.7 KB, 0.97 KB gzip, on every page only when a track exists (today 0). `check-dist` rule 7 fails a build that carries the control, the test track or an `audio/` folder: verified by building once with `AUDIO_FIXTURE=1` (9 failures) and once without (OK). F4c-19 gets a test of its own on the built site: Movimento off leaves no running infinite animation on any page type and survives a reload (article: 13 → 0; home after selecting a cube: 1 → 0; the Esplora bridge on the 8-node fixture: > 0 → 0).
- 2026-12-07: F4c-11…13 evidence. Lighthouse 12.8.2 (installed in the session scratchpad, not a project dependency), accessibility category, headless Chromium 1243, mobile and desktop presets: 100 on /, /p/riemann-e-le-macchine/, /p/lo-stesso-fiume/, /esplora/, /leggi/ (default theme, no stored choice). One zero-weight audit fails on Lo stesso fiume: `td-has-header` (comparison table: empty corner `<th>`, first column of `<td>`). Fix belongs to the Markdown→HTML pipeline (first-column cells as `<th scope="row">` when the corner header is empty), not to the article text; proposed, not done. F4c-12 is now enforced: `check-dist` rule 8 sums gzip (level 9) of inline scripts and external modules with their imported chunks, JSON blocks excluded; budgets home 25, articles 35, every other page 40 KB. Measured: home 2.43, articles 9.29–9.68, Esplora 8.01, others 1.15 KB. Verified the rule fails with a 5 KB article budget. F4c-13: 36 references, CI job `visual` green on main (b546078).
- 2026-12-07: author review of the open proposals. Approved: pinch zoom on Esplora, remembering the levers panel, flick to turn, row headers for tables with an empty corner (criteria F4c-34…37). Confirmed: the mouse drag zone stays the outer fifth of the page; the levers panel starts closed on narrow screens; the synthetic `relates` chain in the test fixture is fine (tests only, never published). The author also wrote «Verifica degli elementi 3D»: meaning not yet clarified, nothing done for it.
- 2026-12-07: F4c-34…37 implemented. CI green on 7be93ba (run 47752757367): F4c-34…37 DONE.
  - Flick: speed = change of q over the last 100 ms before release, with the position at the window start interpolated between samples (a pause before the window must not dilute the speed). Threshold 1.2 page widths per second, a chosen value, not a measured one. A flick shortens the settle animation (≥ 180 ms). Existing «release below half returns» tests now rest 160 ms before release: with synthetic events a few ms apart, every drag would otherwise read as a flick. That rest is what a held finger does.
  - Row headers: `src/lib/markdown/rehype-row-headers.mjs`, no dependency. Only tables with an empty corner `<th>` change; today one table (Lo stesso fiume, 3 rows). `font-weight: inherit` on row headers keeps the look: element screenshots of that table are byte-identical to main in the 3 themes at 1280 and 390 px. Lighthouse 12.8.2 on that page: 100, no failed audit (mobile and desktop). axe `td-has-header` fails on main and passes here.
  - Pinch: pointer events on the stage SVG (`touch-action: none`), zoom towards the fingers' midpoint through the same `zoomAt` as the wheel; the click that follows a pinch does not select.
  - Levers: localStorage `x3d-levers` = {fx, fy}, fractions of the free space in the stage; re-applied on resize until the panel is moved again in this visit.
  - Reading JS grows to 10.25 KB gzip (budget 35), Esplora to 8.49 (budget 40).
- 2026-12-07: «Verifica degli elementi 3D»: the author chose both a visual review together and automated checks on the decisions taken. Review sheets (home at rest and selected, title cube, Esplora at rest and selected; 3 themes × 1280/390 px) produced in the session. Two defects found and fixed before the review:
  - Esplora cubes drew their two BACK walls and culled the front ones (shoelace sign inverted; screen y grows downwards), so every cube read as an open box seen from inside. It was there since F4c-d: the F4c-27 test checked bases, mesh and links, not face orientation. Fix: `facesViewer` in `stage.ts` (area > 0), used by the page. Unit test against an independent criterion (a side is shown iff its centroid is nearer than the prism axis) over 8 azimuths × 3 tilts × 2 focal lengths; it fails with the old sign.
  - Desktop reading: the tumbling title cube overhangs its box by up to 20.9 px above and 3 px left over a full cycle, and the scrolling `.post-head` column clipped it. Fix: padding 1.75rem top / 0.3rem left, given back with negative margins (text moves about 5 px; the column still starts below the site bar, 77.5 vs 76.6 px). New test sweeps the whole tumble at 1280 and 390 px: overhang 0.00.
  - Both change pixels (Esplora cubes, reading header): visual references to be regenerated by CI.
- 2026-12-07: the `[visual-refs]` run on 508d38d reported «References unchanged» and the `visual` job passed against the old references: the cube-face fix changes fewer pixels than `maxDiffPixelRatio: 0.02`, and `--update-snapshots` (Playwright 1.63, default mode `changed`) rewrites only failing references. The committed Esplora references therefore still showed the open-box cubes. Fix: the refs workflow now runs `--update-snapshots=all`. Open question for the author: the 2% tolerance cannot see a defect of this size; tightening it is a decision on test strictness vs. runner noise.
- 2026-12-07: author decisions on the 3D review. (a) Home: lighten the unselected columns. Applied to the dark themes only, through a new token `cube.dim` (the base the unselected faces fade towards: `muted` 35% over `bg` on dark themes, `bg` on ambra); the ambra issue raised was the opposite (very pale columns), so ambra is unchanged. (b) Esplora phone sheet: lower. A CSS percentage resolves against the whole app (toolbar included), so `--sheet-h` is computed from the stage in a ResizeObserver. (c) Desktop legend: hidden during a selection (faded, kept in the accessibility tree). (d) Screenshot tolerance: stays at 2%.
- 2026-12-07: frame rate on an emulated phone (Pixel 7 profile, CDP CPU throttling, headless Chromium without GPU in the session container; rAF intervals over 2 s, so main-thread frames only — compositor-driven CSS animations on the home are not fully counted). ×4: home camera 60, home drift 59.5, Esplora fly 58, Esplora idle 60, title cube 60 fps; worst frame 33 ms. ×6: Esplora fly 47.8 fps (p95 33 ms, worst 50 ms), everything else 59–60. No threshold set: an automated FPS check needs the author's target and a runner-stable method.
- 2026-12-07: CI green on ee51d0f (run 47757319903, 105 passed): F4c-38…40 DONE.
- 2026-12-07: author decisions: darken the ambra columns (`cube.dim` = `muted` 25% over `bg`, #d8ccb0: walls 1.26 → 1.55, selected column 1.70–2.12); FPS check in CI at 45 (the author wrote «45%», read as 45 fps at CPU ×6, the proposal it answered). Local: 59.0 / 60.0 / 49.6 / 60.0 / 60.0 fps; the Esplora camera flight has the smallest margin.
- 2026-12-07: CI green on 4bbd651 (run 47766788796, 110 passed): F4c-41 and F4c-42 DONE. Runner FPS at ×6: 59.0 / 60.0 / 47.1 / 60.0 / 60.0; the Esplora camera flight is 2.1 fps above the threshold (worst frame 66.6 ms): the smallest margin in the suite.
- 2026-12-07: F4c-41 failed on the next head (83b69a1, docs only; run 47767278904): Esplora camera flight 41.2 fps. Root cause in the code, not the runner: 5 local runs of the old build gave 44.6 / 47.0 / 47.1 / 50.1 / 50.6 (one below 45). Profile at CPU ×6: setAttribute on 456 paths 266 ms, path-string building 189 ms, getBoundingClientRect 54 ms (forced layout after the previous frame's writes). Fix: floor pieces bucketed by opacity rounded to 0.02 share one path (64 paths in all), stage/sheet size cached and invalidated by the ResizeObserver and sheet toggles. 5 local runs: 55.5 / 55.5 / 55.5 / 56.5 / 57.5. F4c-14/27 test now counts quads as subpaths and caps the floor at 60 paths. F4c-41 back to NOT-DONE until CI is green on the fix.
- 2026-12-07: CI green on 1afa821 (run 47768370433, 110 passed): F4c-41 DONE again. Runner FPS at ×6: 59.5 / 59.0 / 55.5 / 60.0 / 60.0 (Esplora flight was 41.2–47.1 before the fix). The refs bot (mode `all`) also rewrote home and essay references the change does not touch: sub-tolerance rendering noise.
- 2026-12-07: second revision requested by the author after PR #27 (Esplora gestures, levers, panel curl; home on the Esplora engine; Leggi in 3D with the hexagon background). Answers: no roll; levers act on cubes and links, from a start cube when nothing is selected; home keeps the watermark and gets the gestures; four Leggi mock-ups, the fourth (wireframe sphere) proposed by the author. Criteria F4c-43…54 written as PROPOSED, awaiting approval.
- 2026-12-07: the author approved F4c-43…54. Start cube for the levers with no selection: the most recent article (not the highest PageRank, which below 6 nodes the site itself calls not meaningful).
- 2026-12-07: conflict found on the fixture graph: with ≥ 6 nodes, activation-driven heights at rest would erase the PageRank encoding (F4c-16). Author decision («A riposo: legami e luce»): at rest with ≥ 6 nodes heights stay PageRank and the levers act on links (width, brightness) and cube transparency; with a selection, or below 6 nodes, heights follow the activation. This narrows F4c-44 and the F4c-16 note in the second revision. The start cube gets a dashed top outline (`.origin`) and the legend reads «Parte da: … (il più recente)».
- 2026-12-07: CI on e862835 (runs 47779389248 refs, 47779396711 visual): 113 passed, 1 failed, F4c-28: the wheel test point (30%, 40% of the stage) fell on the levers panel, which the «Parte da» line made taller on the runner; the wheel is ignored over the levers by design. Test point moved to the free floor (55%, 75%) with an assertion that nothing covers it. The refs bot did not commit, so the Esplora references are regenerated on the next push.
- 2026-12-07: F4c-46 implemented. The curl (geometry, WAAPI clock, close, motion-off end, drag-follow with flick) moved from the reader's inline script to `src/scripts/curl.ts`; the reader keeps its gestures and page logic and became a bundled module (gzip 5.2 KB, was inline and unminified); `check-dist` rule 6 now recognises the reader by its bundle name instead of `data-reader`. Esplora: a panel change curls a copy of the panel (ids stripped) over the real one, 1150 ms, same easing; back = previous panel uncurls; sideways drag on the panel takes the page (mouse by the outer fifth, as in the reader; `touch-action: pan-y` keeps vertical scrolling); quiet refreshes (levers) and a closed sheet never curl. `curlEndNow` now closes synchronously, so a new turn during a curl cannot be overwritten by the old one's late close. Local: reader 24/24, Esplora + fixture 26/26; screenshots mid-turn in the 3 themes at 1280 and 412 px, no horizontal overflow.
- 2026-12-07: CI on c95065e: refs job red on F4c-41 (Esplora camera flight 41.7 fps), visual job green on the same code (50.6); e862835 gave 52.1; before Block L 55.5–56.0. Local comparison at CPU ×14, 4 runs each: c95065e 30.3–37.2, without the link transitions 35.7–41.0, before Block L (1afa821) 33.2–36.7: no measurable regression from Block L; the runner's spread on one build (41.7–52.1) exceeds the margin. Fix in the engine instead of the threshold: every floor vertex stored once and projected once per frame (a corner was projected by up to four quads and two lines), camera trigonometry once per frame (`projector()` in stage.ts). ×14: 39.2–42.0. Output unchanged: every SVG path `d` byte-identical to c95065e at rest and after a selection.
- 2026-12-07: F4c-52 implemented: `/leggi/` gets the reader's tessellation (same seed, size, 15% opacity and 80→20% fade) as `.page-bg`, fixed behind the content (z-index -1), without JS, at every width. Test `leggi.spec.ts`: text made transparent, page captured, every visible text run scanned pixel by pixel against its computed colour. Worst ratio: neon-viola 6.61 / 6.63, neon-corallo 7.53 / 7.74, ambra 5.45 / 5.45 (390 / 1280 px). Counter-check: with the layer at opacity 1 the test fails (1.77, 3.42).
- 2026-12-07: CI green on b6ad7fb (visual run 47782692135 and refs run 47782682643, 116 passed each): F4c-43…46 DONE. Esplora camera flight at CPU ×6: 54.5 and 58.5 fps (41.7 on c95065e before the vertex fix). The refs bot committed bf84b4e.
- 2026-12-07: CI green on b74d672 (visual run 47783431874, refs run 47783425612, 122 passed each): F4c-52 DONE, runner contrast identical to local (6.61 / 7.53 / 5.45 worst). Esplora flight 59.5 and 55.5 fps. F4c-53: four mock-up sheets (A shelf, B carousel, C notebook, D wireframe sphere) rendered with the five published articles and shown to the author; awaiting the choice. Mock-ups are not committed (generated into dist/_mock from a scratch script).
- 2026-12-07: F4c-47 implemented. `src/scripts/engine3d.ts`: SVG scaffolding, floor paths, cube faces, camera fly/jump tween, height tween, draw with back-face culling and depth order; the page passes `view()` (viewBox and origin) and an `overlay` hook (Esplora links, drawn between floor and cubes). Pure part in `stage.ts`: `buildFloor()` (vertex table, light, opacity buckets) and `projector()`, unit-tested (each vertex once: 720 vertices for 1684 corners; every visible quad once; ≤ 60 paths; deterministic; `projector` = `project`). Evidence that Esplora is unchanged: every element and attribute of the stage SVG byte-identical to 86882a4 at rest, after a selection and after a rotation, at 1280 and 412 px; Esplora screenshots pass against the CI references locally. Local flight 57.0–58.0 fps. The home will use the same module in F4c-51, which closes the «and by the home» half of the criterion.
- 2026-12-07: CI green on c983181 (run 47785313423, 122 passed): F4c-47 DONE on its stated verification (Esplora references unchanged in 3 themes × 2 widths, unit tests). Flight 55.0 fps. Its use by the home is verified by F4c-51.
- 2026-12-07: WCAG source retrieved in the session (environment «run-off-at-the-mouth» created with the author's approval, www.w3.org allowed). WCAG 2.2, W3C Recommendation 12 December 2024, https://www.w3.org/TR/WCAG22/ — SC 2.5.7 Dragging Movements (AA): «All functionality that uses a dragging movement for operation can be achieved by a single pointer without dragging, unless dragging is essential or the functionality is determined by the user agent and not modified by the author.» SC 2.5.1 Pointer Gestures (A): «All functionality that uses multipoint or path-based gestures for operation can be operated with a single pointer without a path-based gesture, unless a multipoint or path-based gesture is essential.» Understanding 2.5.7 (https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html): the requirement «is separate from keyboard accessibility because people using a touchscreen device may not use a physical keyboard»; the single-pointer alternative «can't exclusively rely on a path-based gesture, such as swiping or "flicking"». Consequences for F4c-49: the alternative to every drag and to pinch/twist is a tap/click target (buttons), not keys alone. Gap found in shipped code: the levers panel moves only by drag (grip) or arrow keys (F4c-29), so it lacks a single-pointer alternative; proposed to cover it in F4c-49. Page curl drag (reader, Esplora panels) already has button alternatives (page/panel ← →).
- 2026-12-07: F4c-53 decided by the author: sheet D (wireframe sphere), quote: «scelgo la tavola D, con un effetto glass isomorfico sulla sfera, debole, senza appesantire il resto; alla selezione del cubo, al posto del tratteggio, una debole sfera traslucida che lo contiene con la scena che porta in evidenza la selezione (solo pan, niente zoom).» F4c-54 refined below as PROPOSED, awaiting approval.

### F4c-54 refined (after F4c-53; APPROVED by the author on 2026-12-07)
| # | Criterion | Verification |
|---|---|---|
| F4c-54a | `/leggi/` shows a faint wireframe sphere drawn by the shared engine (F4c-47), with a weak glass effect on the sphere (translucent fill, a soft highlight and rim); the hexagon background (F4c-52) stays; text ≥ 4.5:1 | Playwright: engine module loaded, sphere present; contrast as F4c-52; screenshots in 3 themes |
| F4c-54b | One cube per published article inside the sphere, seeded random but evenly spread (minimum distance between cubes), deterministic across builds; top colour = level, as on the home | unit test of the placement (min distance, inside the ball, deterministic); Playwright: cubes = published posts |
| F4c-54c | Choosing a cube (tap, click, Enter) wraps it in a faint translucent sphere (no dashed ring) and pans the scene to bring it forward: pan only, the zoom stays the same; the 2D card opens over part of the scene, which stays visible (desktop: card ≤ 40% of the width; phone: card ≤ 55% of the height) | Playwright: selection sphere present, dashed ring absent, zoom unchanged, camera focus moves towards the cube, card size bounds |
| F4c-54d | No page scroll at 1280×800 and 390×844 unless the content does not fit; every article reachable without JS (the list stays in the DOM) and by keyboard; axe clean | Playwright + axe; no-JS test |
| F4c-54e | Movimento off → no camera tween; F4c-41 holds on `/leggi/` (≥ 45 fps at CPU ×6 on an emulated phone, selection pan) | fps.spec.ts extended |
- 2026-12-07: the author approved F4c-54a…e and the reading of «glass isomorfico» as frosted glass (glassmorphism: translucent fill, the hexagons behind slightly blurred, soft highlight, light rim, all faint). If the blur breaks F4c-54e on the emulated phone, it goes and the rest stays.
- 2026-12-07: F4c-48 implemented in `explore3d.ts` (pointer events on the stage: 1 pointer = pan, 2 = twist rotate + midpoint-vertical tilt + pinch zoom; middle button = rotate/tilt; 6 px drag threshold; tilt clamped to 25–75°). Local evidence (2 new Playwright tests): left drag −120/−40 px → pan −120/−40, az/tilt/zoom unchanged; middle drag +100/+40 px → az −35°, tilt +10°; five 80 px middle drags each way → tilt 75 then 25; touch one-finger drag → pan, no selection; 30° twist → az −30°, zoom and tilt unchanged; two fingers down 40 px → tilt +10°. No roll: the zero-lean line of vertical cube edges is at x 104.1 against the camera focus at 103.5 (residual 0.25°). Test F4c-28 renamed: a left drag now pans and still never rotates. Full local run: 114 passed, 10 failed (the known 390 px font diffs on home, leggi, trucco, 404). F4c-48 stays NOT-DONE until CI.
- 2026-12-07: F4c-49 implemented. View pad (closed: 3rem circle at the bottom right of the stage, like the levers; open: 3x3 grid of 2.75rem buttons): pan 60 px ×4, rotate ±15°, tilt ±5° clamped 25–75°, close; the legend steps aside while it is open. Map keys (capture on the SVG, so on a focused cube too): Shift+arrows pan, Q/E rotate, R/F tilt, +/= and - zoom; plain arrows keep moving between cubes (X5); `aria-keyshortcuts` and the SVG label name them. Levers handle: a tap/click without a 4 px move, or Enter/Space, sends the panel to the next corner clockwise (8 px inset), closing the 2.5.7 gap found in F4c-29. Reset also shows after a tilt. Local evidence: pad left+down+rot++2×tilt+ → pan −60/+60, az +15, tilt +10; 10 more tilt+ → 75, 20 tilt- → 25; keys → pan +60/−60, az −15, tilt +5, zoom ×1.25, no cube selected; levers corners [8,8] → top right → bottom right (Enter) → bottom left, 8 px each. All 9 pad targets ≥ 44 px. Screenshots open pad 3 themes × 1280/390: no horizontal overflow (scrollWidth = innerWidth). Full local run 116 passed, 10 failed (known 390 px font diffs). F4c-49 stays NOT-DONE until CI.
