# Phase spec: F4f · Author's fix list of 2026-12-11

Status: DONE (2026-12-11; spec approved by the author on 2026-12-11: «Approvata»)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-11

## Objective (one sentence)
Fix the ten problems the author listed on 2026-12-11 (scenes that flash the list before the 3D view, Leggi sphere layout and card, Esplora panels, music across pages and a now-playing line, home padding, colophon motion, Leggi header consistency), and settle the right-click request against F4a-7 before any code.

## Author's request (verbatim, 2026-12-11)
> 1. disabilitare il tasto destro del mouse sulle pagine - decidiamo poi se aggiungerne uno custom;
> 2. spesso le sezioni "Leggi" ed "Esplora" si presentano in stato lettura e poi mostrano la scena 3D - verificare e correggere;
> 3. i pannelli su "Esplora" partono sempre chiusi;
> 4. Al cambio pagina se la musica è attiva deve riattivarsi in automatico;
> 5. In "Leggi" modalità sfera - aggiungere una linea (spezzata o morbida) dal cubo selezionato al pannello che comparee fare in modo che il pannello sia draggabile (la linea dev seguire lo spostamento);
> 6. In "Leggi" modalità sfera - la scena 3D è troppo stretta oppure si deve imporre il limite ai bordi, trova la strada migliore - preferirei una scena in tutta larghezza
> 7. Necessario nell'header le info su cosa si sta ascoltando - piccolo non invadente;
> 8. Leverei il padding dal tag main in homepage;
> 9. Nel colophon 3D le sezioni che diventano i piani lettura hanno un aniomazione troppo rigida/plastica - trova qualcosa di più fluido e morbido senza scatti;
> 10. In "Leggi" tra sfera ed elenco c'è una differenza di dimensioni del titolo e della barra di ricarca - confonde. sistemalo

## Diagnosis (measured in the code on 2026-12-11)
- **Item 1** conflicts with F4a-7 (no copy blocking; confirmed by the author on 2026-12-08: «Mantieni F4a-7») and with the `check-dist` rule `copy-block` (`scripts/check-dist.mjs:90`), which fails the build on any `contextmenu` listener. A blocked context menu does not protect the text (keyboard shortcuts, view-source, reader mode and the feed still expose it) and it removes the reader's own tools: open link in a new tab, translate, look up, spell-check, accessibility extensions. → decision F4f-D1.
- **Item 2**: the server renders the list; `html.l3d` (Leggi, `src/scripts/leggi3d.ts`) and `html.x3d` (Esplora, `src/scripts/explore3d.ts:28`) are added by module scripts after the bundle loads, so the list is painted first and then swapped for the scene. Fix: set the class in an inline pre-paint script in `<head>` (as Base.astro already does for theme and motion), with the same media query the scene uses, and let CSS show the scene shell and hide the list from the first paint; the scene script removes the class if it does not start.
- **Item 3**: today the view pad starts closed, the levers panel starts open on wide screens (`aria-expanded="true"`, esplora/index.astro:312) and the panels sheet starts closed below 980 px. Reading of the request to be confirmed → F4f-D2.
- **Item 4**: the site is a multi-page site, so each page change destroys the audio element; FA-6 offers «riprendi» on the next page but waits for a press. Browsers decide whether a page may start sound on its own: Chrome documents that content reached from a page of the same origin is not blocked ([developer.chrome.com/blog/web-audio-autoplay](https://developer.chrome.com/blog/web-audio-autoplay), retrieved 2026-12-11); Firefox blocks media with sound by default ([support.mozilla.org/kb/block-autoplay](https://support.mozilla.org/kb/block-autoplay), retrieved 2026-12-11); Safari's policy was not retrieved in this session and is not assumed. → decision F4f-D3.
- **Item 5**: the card (`.l3d-card`) is fixed top-right (bottom sheet below 40rem) and is not connected to the cube.
- **Item 6**: the stage lives inside `.wrap` (`max-width: 64rem`, global.css:49), so on wide screens the sphere sits in a narrow column. Recommended: full-width stage (the page already fits the viewport, `html.l3d`), title bar kept aligned with the header, card and pad bounded by the stage edges.
- **Item 7**: FA-D5 (b) («the current track's name next to the control») was declined on 2026-12-07 for header space at 320 px (F4c-33). The new request supersedes it; the one-row header at 320–1600 px (F4c-33) must still hold.
- **Item 8**: `main { padding: 2.5rem 0 4rem; }` (global.css:124) applies to the home too.
- **Item 9**: the section-to-plane move (`src/scripts/colophon3d.ts`) is a 700 ms cubic ease-out tween plus a clip-path ghost with a middle keyframe at 45–55% (`ease-in-out` on each leg): the speed drops to zero at the middle keyframe and restarts, which reads as a jerk; the panel and link fade in only near the end. Fix: one continuous curve (single segment, no velocity stop), longer duration (about 1000–1100 ms), the fade overlapped with the move, motion-off still instant.
- **Item 10**: in sphere mode `html.l3d .l3d-bar h1 { font-size: 1.35rem }` (1.15rem below 40rem); in list mode the h1 takes the default size and the bar its default layout. Fix: one size and one bar layout for both modes.

## Author decisions (2026-12-11, verbatim)
- F4f-D1: «Solo scene 3D» (blocked only on the 3D scenes and the zoom modal; F4a-7 holds on the text).
- F4f-D2: «Tutti chiusi all'avvio» (every panel starts closed, at every width).
- F4f-D3: «Riprova + primo tocco» (resume at once; where the browser refuses, at the reader's first click, tap or key).
- Spec: «Approvata», with: smooth (curved) line cube→card; sphere scene full width; title and artist small in the header (inside «Opzioni» below 40rem).
- Supersedes FA-D5 (b) declined on 2026-12-07 and the levers panel starting open on wide screens.

## Decisions asked of the author
| # | Question | Options | Recommendation |
|---|---|---|---|
| F4f-D1 | Right-click (item 1) against F4a-7 | (a) keep F4a-7: no blocking anywhere; a custom menu can come later as an addition, not a replacement; (b) block it only on the 3D scenes and the zoom modal, where the native menu has no use and interrupts dragging; (c) block it on every page (overrides F4a-7, the `copy-block` check is changed) | (b): it removes the interference where it exists, keeps the reader's tools on the text, and is honest about not being protection |
| F4f-D2 | Esplora panels (item 3) | (a) every panel (view pad, levers, panels sheet) starts closed at every width; (b) they start as the reader left them (remembered in this browser only) | (a) if the request is «they must always start closed» |
| F4f-D3 | Music after a page change (item 4) | (a) the new page tries to resume at once; where the browser refuses, it resumes at the reader's first click, tap or key anywhere on the page (no press on the audio button needed); (b) client-side navigation (Astro view transitions) so the player never stops: guaranteed in every browser, but every page script must be rewritten for re-entry (3D scenes, reader) and the change is large | (a): small, keeps D3 (nothing plays without a prior press by the reader), works without a click in Chrome per the source above |

## Scope
In: the ten items, as decided.
Out: a custom context menu (the author decides later); editing article text; new tracks or changes to the audio files.

## Acceptance criteria

| # | Criterion | How to verify | Result | Evidence |
|---|---|---|---|---|
| F4f-1 | Right-click per F4f-D1; `check-dist` updated only as far as the decision requires and still fails on copy blocking in the text | Playwright `contextmenu` defaultPrevented per zone + `check-dist` | PASS | test `F4f-1` + check-dist negative examples; [CI 7cf359e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48843370087) |
| F4f-2 | Leggi and Esplora: with JS, the first paint already shows the scene shell, never the list; without JS or below the scene's media query, the list as today | Playwright: screenshot / DOM state at first paint with the bundle delayed; no-JS run | PASS | tests `F4f-2` (bundle delayed 1.5 s; no-JS-size window); [CI 7cf359e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48843370087) |
| F4f-3 | Esplora panels start as decided in F4f-D2 at 390 and 1280 px | Playwright | PASS | test `F4f-3` (390, 1280); [CI 7cf359e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48843370087) |
| F4f-4 | Music playing on page A keeps playing on page B (same track, ±0.5 s) per F4f-D3; nothing plays if it was paused or never started (D3, FA-5) | Playwright on the fixture: playing → navigate → playing; paused → navigate → paused | PASS | tests `F4f-4` (resume, refusal → first tap, paused); [CI 7cf359e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48843370087) |
| F4f-5 | Leggi sphere: a smooth line joins the selected cube to the card; the card can be dragged (mouse, touch, keyboard Alt+arrows as in `movable.ts`), stays inside the stage, and the line follows the drag and the rotation | Playwright: line endpoints at cube centre and card edge (±2 px) before and after drag and rotation | PASS | test `F4f-5` (line on card edge, drag, rotation, Alt+arrows); [CI 7cf359e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48843370087) |
| F4f-6 | Leggi sphere: the stage takes the full viewport width at 1280 and 1600 px; sphere centred and whole; card and pad inside the stage; no horizontal overflow 320–1600 px | Playwright measurement + screenshots | PASS | test `F4f-6` (320, 390, 1280, 1600); [CI 7cf359e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48843370087) |
| F4f-7 | Header: a small line with the current track (title · artist) while the music is playing or paused with a position; nothing before the first press; the header stays one row 320–1600 px (F4c-33); credits link kept | Playwright + screenshots 3 themes | PASS | test `F4f-7` (header height constant 320–1600); [CI 7cf359e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48843370087) |
| F4f-8 | Home: `main` has no padding; nothing else on the home moves | computed style + screenshot | PASS | test `F4f-8`; [CI 7cf359e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48843370087) |
| F4f-9 | Colophon: the section-to-plane move is one continuous curve (no frame where the speed drops to zero before the end), about 1000–1100 ms; motion off is still instant | sampled positions per frame in Playwright: speed > 0 until the last 5% | PASS | test `F4f-9` (one speed peak; findings); [CI 7cf359e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48843370087) |
| F4f-10 | Leggi: title and search bar have the same size and position in sphere and list mode | Playwright: bounding boxes equal (±1 px) at 390 and 1280 px | PASS | test `F4f-10` (±1 px); [CI 7cf359e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48843370087) |
| F4f-11 | Gates green: npm test, contrast, build, check-dist, test:visual on CI (references regenerated on the runner); 3 themes, 390 and 1280 px; axe without violations on the changed pages | CI run link | PASS | full suite + refs 87e0d40; [CI 7cf359e](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/48843370087) |

## Constraints
- Language: agent-facing files in English; human-facing text in Italian.
- D3 (FA): no sound and no download before the reader's first press on the audio control, ever.
- JS budgets of F4c still hold (home ≤ 25 KB, reading ≤ 35 KB gzip).

## Findings (append-only, dated)
- 2026-12-11: Diagnosis above, from the code at 7a3b0b0.
- 2026-12-11: Implementation. Item 4: Chrome resumed the music after a same-origin link click with no new press
  (headless Chromium, `--autoplay-policy=document-user-activation-required`); it refused it after a browser-initiated
  `goto`, which is how the refusal path (first tap resumes) is exercised in `f4f-fixture.spec.ts` together with a
  stubbed refusal. Firefox and Safari not run in this session.
- 2026-12-11: Item 9: the first rewrite on a symmetric cubic ease-in-out stood almost still for ~300 ms (sampled
  clip-path: < 0.1 px/frame up to 250 ms); replaced by cubic-bezier(0.3, 0, 0.15, 1): under way at ~170 ms, long soft
  landing, one speed peak. The criterion F4f-9 is measured as «speed rises to one peak, then falls» (10% noise), which
  the old two-leg move fails at its middle keyframe.
- 2026-12-11: Tests written for the superseded decisions were adapted, not deleted: Esplora tests open levers and
  panels first on wide screens (`open()` in esplora.spec.ts); F4c-31 and FA-6 pause before the page change (the
  press-to-resume path); F4e-7 starts from the closed levers. `check-dist` copy-block: a contextmenu listener outside
  `[data-nomenu]` and a text container carrying the marker both fail (checked on a broken copy of dist/esplora).
- 2026-12-11: Local Playwright: the F4f tests pass (13); the screenshot comparisons for saggio, 404 and colophon3d
  fail also on `main` without these changes (local font rendering); references are regenerated on the runner.
- 2026-12-11: Visual references regenerated on the runner: workflow run 48842216019, commit 87e0d40 (15 files: home,
  leggi, esplora in 3 themes; colophon, saggio and 404 unchanged). Checked by eye: esplora viola 1280 (panels closed,
  levers as a circle), leggi corallo 390, home viola 1280 (no padding above the hero).
- 2026-12-11: CI on 7cf359e (run 48843370087): test and visual jobs green against the runner's references. Phase DONE.
- 2026-12-11: F4f-9 failed on the runner on eeadbc8 (passed on 7cf359e). Root cause: the test timed samples with the
  frame clock (`performance.now()` in rAF); under load the frames are irregular, so the speed between samples jumped
  while the animation itself was smooth. Reproduced locally: 12 runs × 6 workers, 7 failed with the frame clock;
  with the animation's own `currentTime` as the time base, 12/12 passed. The criterion is unchanged. The phase stays
  DONE pending green CI on the fix.
- 2026-12-11: CI on d845eb0 (run 48845475581): test and visual green, F4f-9 included.
