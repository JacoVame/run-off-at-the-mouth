# Phase spec: F4c · UI/UX revamp, direction C «Tassellazione viva»

Status: DRAFT, awaiting author approval (do not implement)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-06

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
| R8 | Audio in home and reading, with pause/mute; music in a later phase | One audio control in the header (play/pause, mute), off until the reader presses play; preference remembered locally |
| E | Esplora with the same intents | **To be discussed before approval** (proposals in the session, 2026-12-06) |

## Risks and author decisions needed before coding
- **R6 paged reading is the highest-risk item.** Findings the author must weigh:
  1. Sections longer than one screen cannot be shown «without scrollbar» unless split into pages; page breaks depend on viewport, font size and zoom, so pagination is computed at runtime and recomputed on resize and zoom.
  2. Accessibility limits fixed by the author: reflow at 320 CSS px and 200% text zoom must still work; keyboard (arrows, PageUp/PageDown, Home/End), screen readers (the whole text stays in the DOM, pages are a visual layer), find-in-page, text selection, anchors and print.
  3. Wheel/trackpad inertia can fire several turns for one gesture: gestures must be debounced (one turn per gesture).
  4. Horizontal swipe at the screen edge collides with the browser's back/forward gesture on phones.
  5. Wide figures (Riemann's SVG charts, tables, code) need a rule: a figure never splits across pages.
  - Proposal: paged mode as default **with a «lettura continua» switch**, and automatic fallback to continuous reading with reduced motion, without JS, at high zoom or when a page cannot fit an element. Decision D1.
- **R7 and the home cubes: continuous motion longer than 5 s next to other content** falls under WCAG 2.2.2 Pause, Stop, Hide (Level A), which asks for a mechanism to pause/stop/hide it; one mechanism for all moving elements is acceptable ([W3C Understanding 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide)). Proposal: one «movimento» control next to the audio control, defaulting to off when `prefers-reduced-motion: reduce`. Decision D2.
- **R8 audio: autoplay is not possible.** Chrome may block playback until a user click or tap, and a Web Audio context created before a gesture starts suspended ([Chrome autoplay policy](https://developer.chrome.com/blog/autoplay)). Audio that plays automatically for more than 3 s needs a pause/stop or independent volume control (WCAG 1.4.2, [W3C Understanding 1.4.2](https://www.w3.org/WAI/WCAG21/Understanding/audio-control.html)). Proposal: audio starts only on the reader's press. Decision D3. Music itself is a later phase.
- **Remotion** is a video composition tool; its Player embeds a composition as a React component, rendering to MP4 is separate ([remotion.dev/docs/player](https://remotion.dev/docs/player/)). Proposal: not used for UI motion in F4c; possible later for pre-rendered article covers. Decision D4.
- **Page transitions** (home cube → article header): cross-document View Transitions with `@view-transition { navigation: auto; }` on both pages, plain navigation where unsupported ([Chrome for Developers](https://developer.chrome.com/docs/web-platform/view-transitions/cross-document)). Browser support figures in the retrieved sources disagree (Firefox «not supported» vs 147; Safari 18.2 vs 26.2): re-verify before implementation.
- **Fonts**: the canvas uses Google Fonts (Fraunces, Source Serif 4, JetBrains Mono); production self-hosts them (zero third-party calls). Fraunces is new to the site: decision D5.

## Budgets (replace F1-5 for this phase; numbers are proposals, decision D6)
| Page | JS (gzip) | Notes |
|---|---|---|
| Home | ≤ 25 KB | 3D cubes, card animation, paging, audio control |
| Reading | ≤ 35 KB | paged reader, gestures, 3D cube, margin, audio control |
| Esplora | ≤ 60 KB | to be set after the Esplora discussion |
| Any page, no JS | fully readable | continuous layout, all content present |

## Acceptance criteria (draft, binary; finalised after D1–D6 and Esplora)
| # | Criterion | How to verify |
|---|---|---|
| F4c-1 | Article cubes render in 3D in the three themes; clicking a cube moves the view and selects it; keyboard (Tab + Enter) does the same | Playwright: click and keyboard per cube, screenshots 3 themes |
| F4c-2 | Abstract card keeps its styling; the change animation completes in ≤ 2000 ms | Playwright: `getAnimations()` total duration ≤ 2000 ms; computed styles equal before/after |
| F4c-3 | Footer shows «…più potenti del continuo…», right-aligned, on every page | `check-dist` text check + screenshot |
| F4c-4 | «Tutti i cubi» shows at most 6 per page with next/previous arrows; no scrollbar; screen readers get the full list; no JS shows all | Playwright with 7+ fixture posts; axe; JS-disabled run |
| F4c-5 | Reading background: hexagon aggregation fading into `--bg`; body text contrast ≥ 4.5:1 at every sampled point under text | Contrast sampled on screenshots under text boxes, 3 themes |
| F4c-6 | Paged reading: no scrollbar; one wheel/swipe gesture = exactly one turn; vertical = section, horizontal = page; keyboard equivalents | Playwright gesture simulation; count turns per gesture |
| F4c-7 | Paged reading falls back to continuous with reduced motion, without JS, at 200% zoom, and on the «lettura continua» switch | Playwright per condition |
| F4c-8 | No figure, table or code block is split across pages | Fixture essays (Riemann, Il vuoto, LINQ): bounding boxes inside one page |
| F4c-9 | Header cube rotates on 3 axes with perimeter vibration; stops with the motion control and with reduced motion | Playwright: `getAnimations()` paused/absent |
| F4c-10 | Audio control (play/pause, mute) in header; nothing plays before a user press; preference persists | Playwright: no `play()` before click |
| F4c-11 | Lighthouse accessibility ≥ 95 and contrast check green on home, reading, Esplora | Lighthouse + `check-contrast` |
| F4c-12 | Per-page JS budgets (D6) respected | build output measured |
| F4c-13 | Visual regression: reference screenshots per page × theme × width in CI | CI job green |
| F4c-14 | Esplora criteria | after discussion |

## Proposed sub-phases (one branch, PR per sub-phase)
1. F4c-a Foundations: self-hosted fonts, motion and audio controls, theme tokens for 3D faces, visual regression in CI.
2. F4c-b Home (R1–R4).
3. F4c-c Reading (R5–R7), paged reader with fallbacks.
4. F4c-d Esplora (after discussion).
5. F4c-e Audio player wiring (R8); music in a later phase.

## Out of scope
Music content; online editing/publishing with an admin account (separate phase: static hosting has no server); Remotion video covers (D4); changes to article texts.

## Findings log (append-only, dated)
- 2026-12-06: author mock-ups rewrite article descriptions («Storia un po' comica…» for «goliardica»); the canvas and any implementation use the published frontmatter text.
- 2026-12-06: sources for autoplay, WCAG 2.2.2/1.4.2, Remotion Player and cross-document View Transitions were retrieved via web search snippets in the session (pages not opened in full); re-verify the browser support figures before F4c-c.
