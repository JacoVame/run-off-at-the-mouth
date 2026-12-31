# Phase spec: RV28A · Shared gestures, header volume knob, Home legend

Status: DONE (2026-12-28; 14/14 PASS; spec approved by the author on 2026-12-28: «Selezione A / Ok il resto»)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-28

## Objective (one sentence)
Make the wheel read a whole text page by page and section by section on every paged panel, make every camera move of
every 3D scene smooth, take the decided text selection off panels and scenes, add a volume knob to the header, and
make the Home legend explicit and still.

## Author's request (verbatim, project chat, 2026-12-28; the part assigned to this phase)
> Globali:
> 1. Lo scroll su qualsiasi pannello deve cambiare prima pagina e poi sezione, in questo modo si può fare un intera lettura con il solo scroll
> 2. leva la selezione dai testi dei pannelli e dai test sulle scene 3D, vanno in conflitto con i gesti per cambio pagina e i componenti delle scene
> 3. Aggiungi nell'header una "manopola" per il volume dell'audio del lettore
> 4. In tutte le scene 3D i movimenti di rotazione, tilt e zoom sono fluidi, mentre quelli di traslazione orizzontale e verticale sono a scatti: renderli tutti fluidi
>
> Pagina Home:
> 1. la legenda "altezza = minuti · faccia alta = livello · faccia sinistra = rubrica" non è chiara, renderla più esplicita
> 2. il pulsante "Vista di insieme" quando compare sposta gli elementi verso il basso e questo disturba l'occhio, fai in modo che non succeda
>
> Decidi tu come suddividere piani e fasi, parallellizza il più possibile e chiedi per ogni dubbio, non inventare.

The same review is split into eight parallel phases. This one owns the shared code: the wheel/scroll gesture on
panels, text selection, the camera input of the 3D scenes (`src/scripts/gestures3d.ts`, `src/scripts/engine3d.ts`)
and the header. How essays are split into pages and sections belongs to the essay-pagination phase; this phase only
owns the gesture that moves through them.

## Diagnosis (measured in the code on 2026-12-28, main at 35f39cb)
- **G1 · wheel.** Three paged panels exist:
  - essay reader, `src/pages/p/[...slug].astro:464-487`: a horizontal wheel turns the page, a **vertical wheel jumps
    to the next section** (`nextSec`), so a reader scrolling down skips every page after a section's first. Touch
    swipes follow the same split (`:504-511`).
  - Esplora panels, `src/scripts/explore3d.ts:345-430`: panes turn only by buttons and a sideways drag; the wheel
    scrolls the pane's content (`leafEl`) and stops at its end.
  - Colophon panel, `src/scripts/colophon3d.ts:283-397`: a layer's text is split into pages (buttons, sideways drag,
    ←/→); layers (the sections) change only from the list or the slabs. The wheel does nothing.
- **G2 · selection.** No `user-select` rule exists in `src/`. **F4a-7 (author: «Mantieni F4a-7», 2026-12-08) forbids
  `user-select:none` anywhere in the output**, enforced by `scripts/check-dist.mjs` rule `copy-block`
  (`user-select\s*:\s*none` fails the build). The request supersedes F4a-7 at least in part → decision RV28A-D1.
  F4f-D1 (2026-12-11, «Solo scene 3D») is the precedent: the context menu is held back only on `[data-nomenu]`.
- **G3 · volume.** `src/components/AudioControl.astro` has previous/play/next, the now-playing line and the credits
  link; each track plays at its normalised volume (FA-7, `el.volume = list[idx].v`). There is no reader volume.
  F4c-33: the header stays on one row from 320 to 1600 px; below 60rem the audio controls sit in «Opzioni».
  iOS Safari ignores `HTMLMediaElement.volume` (code comment at `AudioControl.astro:61`; not re-verified this session).
- **G4 · translation.** Every scene puts its pan in the projection origin (`view().ox/oy = centre + v.panX/panY`:
  `home3d.ts:60`, `explore3d.ts:51`, `leggi3d.ts:93`, `chiLenti.ts:85`, `chiExamples.ts:17`), while the engine
  tweens only the camera (`engine3d.ts:91-120`). A pan step of the view pad or of Shift+arrows (60 px,
  `gestures3d.ts:58-60`) is therefore drawn in a single frame; rotation, tilt and zoom steps tween over 1200 ms.
  Measured (Playwright, 1280x900, distinct positions of the first cube in the 90 frames after one pad press):
  | Page | ▶ pan | ▲ pan | ⟳ rotate |
  |---|---|---|---|
  | `/` | 1 | 1 | 69 |
  | `/esplora/` | 1 | 1 | 42 |
  | `/leggi/` | 1 | 1 | 54 |
  Drag, pinch and wheel already follow the pointer frame by frame (`follow` → `jump`).
- **H1 · legend.** `HomeScene.astro:66`: «altezza = minuti · faccia alta = livello · faccia sinistra = rubrica», with
  no key to the colours. What the code draws in article view: column height = reading minutes
  (`columnHeight`, `scene.ts:54`); top face = level (`--face1` per chiunque, `--face2` tecnico, `--face3` per chi
  vuole scavare; `home3d.ts:20`); left face = series (`--cube-side` for «Saggio», `--link` for «Il trucco sul
  tavolo»; `HomeScene.astro:28`, `global.css:216`); the chosen cube in full colour, the others dimmed.
- **H2 · reset button.** The legend row (`global.css:197`, flex-wrap, `min-height: 2.75rem`) gets the «↺ Vista
  d'insieme» button with `hidden` toggled (`home3d.ts:119`): when it appears the row can wrap to two lines and
  everything below moves down.

## Design
- **G1.** One shared module `src/scripts/panelWheel.ts` (the essay reader inlines its equivalent, as it does today):
  one wheel gesture (events closer than 220 ms, inertia included) = one step; down/right = forward, up/left = back.
  Content that scrolls inside the panel scrolls first; the step happens at its edge. Forward = next page; on the last
  page of a section, the first page of the next section; backward symmetric (the previous section opens on its last
  page). Applied to: essay reader (vertical **and** horizontal wheel = page; the flow is continuous, so page by page
  crosses every section; ↑/↓ keys and the section buttons still jump by section; vertical swipes follow the wheel),
  Colophon panel (pages, then the next layer), Esplora panels (panes in order, no wrap at the ends). Ctrl+wheel
  (pinch) is never taken.
- **G2.** As decided in RV28A-D1. Mechanism for the recommended option: a `[data-noselect]` marker on scene stages and
  on the panels over them; one CSS rule `[data-noselect] { user-select: none }` with `pre, code, input, textarea`
  kept selectable; `check-dist` `copy-block` changed from «no `user-select:none`» to «`user-select:none` only in
  that one rule, and the marker never on a text container» (as F4f-1 did for the context menu).
- **G3.** A rotary knob (`role="slider"`, 0–100 %, `aria-valuetext` «Volume 70 %») after «next» in the audio control:
  drag up/down or around, wheel on the knob, ←/→/↑/↓ ±5 %, PageUp/PageDown ±20 %, Home/End. The playback volume is
  `knob × track volume` (FA-7 unchanged at 100 %). Default 100 %; the value is kept in this browser only
  (`localStorage`, as motion and theme). Where the browser ignores `volume` (detected: written 0.5 reads back 1) the
  knob is hidden rather than shown doing nothing. Inside «Opzioni» below 60rem, as the other audio controls.
- **G4.** The engine tweens the projection origin together with the camera: `fly()` records the origin last drawn and
  each tween frame draws at the eased mix of it and the page's current `view()` origin; `jump()` keeps retargeting a
  running tween, as it does for the camera. Pages keep their `view()` as it is. Pan steps therefore move over the same 1200 ms curve
  as rotation; drag and pinch stay frame-exact.
- **H1.** Proposed wording (author to approve or rewrite), article view, with a colour swatch before each value:
  «Altezza della colonna: minuti di lettura · In cima, il livello: ■ Per chiunque ■ Tecnico ■ Per chi vuole scavare ·
  Lato sinistro, la rubrica: ■ Saggio ■ Il trucco sul tavolo». Swatches use the same CSS variables as the cubes, so
  they hold in the three themes. Overview text unchanged.
- **H2.** The button keeps its room at all times (`visibility`, not `display`), and the legend row has one fixed
  height per breakpoint, measured to fit the longest of its two texts: selecting a cube or resetting the view moves
  nothing below the scene.

Delivery: two PRs. PR A = G1–G4 (shared code other phases build on), PR B = H1–H2.

## Acceptance criteria (each binary, each with a verification command or measurement)

| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| RV28A-1 | Essay reader: from page 1, N downward wheel gestures (N = page count − 1) reach the last page visiting every page in order; N upward gestures come back | Playwright on the longest published essay, wide viewport: page index after each gesture | PASS | `rv28a.spec.ts` RV28A-1/4/5 on «Il terzo mondo»: every page forward and back, [CI 52371040324](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52371040324) on db44ffc |
| RV28A-2 | Colophon panel: downward wheel gestures turn the layer's pages, then open the next layer on its first page; upward the previous layer on its last page | Playwright: layer and page after each gesture | PASS | `rv28a.spec.ts` RV28A-2: all layers top to bottom, back opens the previous layer on its last page, [CI 52371040324](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52371040324) on db44ffc |
| RV28A-3 | Esplora panels: a wheel gesture over a pane scrolls its content first, then turns to the next/previous pane; no wrap at the ends | Playwright: scrollTop, then pane index | PASS | `rv28a.spec.ts` RV28A-3, [CI 52371040324](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52371040324) on db44ffc |
| RV28A-4 | One gesture = one step: a trackpad-like burst (30 events in 400 ms) turns exactly one page | Playwright | PASS | 30-event burst = one page (RV28A-1/4/5); F4c-6 updated (vertical = page), [CI 52371040324](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52371040324) on db44ffc |
| RV28A-5 | Ctrl+wheel over a panel turns nothing | Playwright | PASS | Ctrl+wheel leaves page 0 (RV28A-1/4/5), [CI 52371040324](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52371040324) on db44ffc |
| RV28A-6 | Selection as decided in RV28A-D1: a mouse drag across the marked elements selects no text; essays (or what D1 keeps) still select; `pre`/`code` still select | Playwright: `getSelection().toString()` after a drag, per element | PASS | `rv28a.spec.ts` RV28A-6: drag on Esplora and Colophon panels selects 0 chars, `user-select:none` on Home, Leggi, Chi stages and Chi card; essay text selects, `pre` not none, [CI 52371040324](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52371040324) on db44ffc |
| RV28A-7 | `check-dist` `copy-block` passes on the build and still fails on an injected `user-select:none` outside the allowed rule (negative test) | `node scripts/check-dist.mjs` before/after an injection | PASS | `check-dist` OK on the build; injected `.prose{user-select:none}` → «uses user-select:none outside [data-noselect]»; `data-noselect` on `<main>` → «marks a text container» (local, 2026-12-28) |
| RV28A-8 | The knob sets the playback volume to knob × track volume, keys and wheel move it in the stated steps, the value survives a reload | Playwright: `aria-valuenow` and the audio element's `volume` | PASS | `rv28a.spec.ts` RV28A-8 (keys, PageUp/Down, Home/End, wheel notch 5 %, drag, volume written = 0.7 × track, kept after reload), [CI 52371040324](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52371040324) on db44ffc |
| RV28A-9 | F4c-33 still holds with the knob: header on one row, no horizontal overflow, every 80 px from 320 to 1600 px, home and article | Playwright measurement | PASS | F4c-33 test green, [CI 52371040324](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52371040324) on db44ffc; locally header 77 px at every 80 px 320–1600 on the article |
| RV28A-10 | Every pan step (pad ▲▼◀▶, Shift+arrows) is drawn over ≥ 30 distinct positions in 90 frames on `/`, `/esplora/`, `/leggi/`, `/chi/`; with Movimento off it lands in one frame | the measurement in the Diagnosis, repeated | PASS | `rv28a.spec.ts` RV28A-10 on /, /esplora/, /leggi/, /chi/ (≥ 30 positions with motion, ≤ 2 without), [CI 52371040324](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52371040324) on db44ffc; before: 1 position (Diagnosis) |
| RV28A-11 | Drag, pinch and wheel zoom still follow the pointer frame by frame (no tween) | existing visual tests + a drag measurement | PASS | F4c-51, F4c-28/48 drag and wheel tests green, [CI 52371040324](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52371040324) on db44ffc |
| RV28A-12 | Home legend in article view shows the approved wording with swatches whose colours equal the cubes' in the 3 themes; contrast of the text AA | screenshots in 3 themes; `node scripts/check-contrast.mjs` | PASS | legend text approved («Ok il resto», variant A); swatches use `--face1..3`, `--cube-side`, `--link`; screenshots 3 themes in project files rv28a/legenda-*.png; `check-contrast` green; [CI 52371040324](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52371040324) on db44ffc |
| RV28A-13 | Selecting a cube and pressing «Vista d'insieme» move nothing below the scene: the card's top changes by 0 px at 390, 768, 1280, 1600 px | Playwright: `getBoundingClientRect().top` before/after | PASS | `rv28a.spec.ts` RV28A-12/13 at 390, 768, 1280, 1600: card top unchanged, [CI 52371040324](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52371040324) on db44ffc |
| RV28A-14 | Gates: `npm test`, `check-contrast`, `astro build`, `check-dist`, `test:visual` green in CI; screenshots in 3 themes; no mobile overflow | CI runs, screenshots | PASS | `npm test` 99/99, `check-contrast`, build, `check-dist` green; `test` and `visual` green, [CI 52371040324](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52371040324) on db44ffc; references regenerated on the runner (96ed256); screenshots in 3 themes (project files rv28a/) |

## Author decisions (2026-12-28, verbatim: «Selezione A», «Ok il resto»)
- RV28A-D1: option (a), selection off only on the 3D scenes and the panels over them; essays stay selectable. F4a-7
  is superseded there only; `check-dist` `copy-block` allows `user-select:none` in the one `[data-noselect]` rule.
- RV28A-D2: legend A, as proposed (the drawn-cube variant B was shown and not chosen).
- The rest of the spec approved as written.

## Decisions asked of the author
| # | Question | Options | Recommendation |
|---|---|---|---|
| RV28A-D1 | Where does text selection go away? F4a-7 («Mantieni F4a-7») forbids it today | (a) only on the 3D scenes and the panels over them (Esplora, Colophon, Leggi card, «Chi sono» card and labels); essays stay selectable · (b) also the essay pages in the paged reader, code blocks kept selectable · (c) nowhere, F4a-7 unchanged | (a): it removes every conflict the request names on scenes and panels; in the essay reader a mouse drag already starts only from the outer fifth of the page, and copying quotes, code and translating stay possible |
| RV28A-D2 | Legend wording (H1) | as proposed, or the author's text | as proposed |

## Constraints
- Language: agent-facing files in English; human-facing text in Italian.
- Never invent content, relations or data: stop and ask the author.
- Technical claims anchored to files/lines or sources.
- The OFFLINE file stays untouched.

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-28: pan steps measured as single-frame jumps on the three scenes with cubes (table in the Diagnosis);
  cause in the origin, not the camera. On `/chi/` the probe found no cube (`.x-cubes g` absent in its first lens):
  to be measured on its own geometry for RV28A-10.
- 2026-12-28: correction of the first diagnosis: `jump()` during a running tween is not a defect. The frame mixes
  `camFrom` with the new `camTo` at the same progress, so it retargets the flight smoothly; the origin tween keeps the
  same behaviour. On `/chi/` (hashing the whole SVG) before the change: ▶ 1, ▲ 1, ⟳ 72, + 73 distinct frames in 90;
  after: ▶ 73, ▲ 74, ⟳ 72, + 72.
- 2026-12-28: Home legend at 1280 px in its first layout (button beside the text) wrapped into five short lines in the
  hero's scene column; moved the button to its own row under the text. Card top unchanged by choosing a cube and by
  «Vista d'insieme» at 390, 768, 1280, 1600 px (826/882/709/709 px before and after).
- 2026-12-28: in Neon corallo the series swatch «Il trucco sul tavolo» (`--link`) and the level «Per chi vuole
  scavare» (`--face3`) are close in hue: an existing property of the cubes' colours, reported to the author, not
  changed here.
- 2026-12-28: finding EX-F2 (Esplora phase, PR 62) confirmed in `gestures3d.ts`: pointerup/pointercancel were heard
  only on the SVG, so a drag released outside it left `gestured` true and the next cube click was ignored (Home and
  Esplora). Release now heard on the window (capture) and on blur. New test: drag from the Home stage released over
  the legend, then a click on a cube; it fails on the code before the fix («data-view» stays «iso») and passes after.
- 2026-12-28: review on PR 59 (Copilot, comment 5078189363): a drag, pinch or wheel during a running origin tween was
  scaled by the tween's progress (measured: a 40 px drag 250 ms into a pan step moved the picture 28 px). Fixed in
  `jump()`: the same shift is added to the tween's start, so continuous input moves the picture 1:1 while the step
  finishes. New test RV28A-11 (40 ± 6 px): fails before the fix (27.9 px), passes after.
- 2026-12-29: main merged four times while the PR waited (PRs 63, 62, 65, 58, 61); references regenerated on the runner after each (last cc57400). The CI run on a refs-bot commit waits for an Actions approval, so CI is triggered by the next commit of the branch.
- 2026-12-31 (from RV31D-F8, on the author's request): the four tests that turn pages with the wheel (RV28A-1/4/5, RV28A-2, RV28A-3, F4c-6) made two gestures of one when the runner stalled for more than 220 ms between two events. `tests/visual/wheel.ts` now keeps a gesture open until the test ends it; the page's rule and its 220 ms are not touched, and the helper fails if the page stops using them. Checked locally: with a 260 ms stall forced into every gesture the old tests fail 4 of 4 and the new ones pass 4 of 4; on a page broken on purpose (a turn per event) the new ones fail 4 of 4.
