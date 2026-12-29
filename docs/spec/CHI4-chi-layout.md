# Phase spec: CHI4 · «Chi sono», the scene as the opening (variant A)

Status: DONE (14/14 PASS, 2026-12-27; spec approved by the author on 2026-12-26)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-26

## Objective (one sentence)
On `/chi/`, wide screens open on the 3D timeline: a borderless scene that fills the first screen, with the author's header over it and every timeline entry shown as a panel tied to the scene (as in «Leggi»); the rest of the page uses the full width, and long paragraphs are justified.

## Background and decisions (author, 2026-12-26, verbatim)
Requests on the published page (site offline for review since 2026-12-18):
1. «Non è giustificata e adattata all'intera larghezza disponibile»
2. «i capitoli e le visualizzazioni 3D sono troppo in basso, il rischio è non vederle, mi proponi un modo alternativo per mostrarle in un "unica pagina" dove possibile?»
3. «le scene 3D non devono avere limiti laterali netti - al più sfumati verso i bordi della pagina»
4. «Le esperienze vanno separate dai testi e mostrate sempre come pannelli legati alla scena 3D - come nella sezione "Leggi"»
5. «La foto è grande, riducila dal basso e disponi il testo accanto per l'altezza e poi continua sotto»
6. «Cambia il nome in "Luca Gagliano"»

The agent proposed two layouts (wireframes A and B, 1440 px, sent 2026-12-26). Answers:
- «scelgo A» (the scene as the opening of the page).
- Panels: «tutte le voci» (every timeline entry, not only «Esperienza»).
- Below the threshold and without JS the entries go back to text lists: «accetto».
- Justified text: «paragrafi lunghi».

Measured before the change (production build, 1440×900, neon-viola): the page is one 32.5rem column; the 3D stage starts about 2,400 px down a 7,738 px page; the photo is 6.5rem wide, full height of the 360×640 cut-out.

This phase changes decisions approved in CHI (CHI-D6, section order) and CHI3D (the stage inside the reading column, with a frame). Those specs stay as they are; this spec records the change.

## Scope
In (wide = from 47.5rem × 32em with JS, the CHI3D-4 threshold, 3D view chosen):
- **First screen.** The stage fills the viewport under the site header (no frame, no border). Over it, top left: photo, name, signature line and the first paragraph of «Apertura». Bottom left: the lens wheel with «Lente n di 3», name, sentence and line (unchanged texts from `LENTI`), and the «Leggi come testo» switch. Pan/zoom pad bottom right, as today.
- **Borderless scene.** The scene fades towards the page edges: a mask gradient, no hard edge on any side. A visible focus indicator stays (WCAG 2.4.7): the lit entry plus a ring, as in «Leggi», not the stage frame.
- **Panels for every entry.** Choosing any entry (mouse, Enter, Space, arrows: CHI3D-6 unchanged) opens a card tied to its place in the scene by a tether line, like `.l3d-card` in «Leggi». The card shows only data of that entry from `voci.yaml`: kind and era, title and organisation, place and dates, roles with dates, summary, links, «da verificare» if so. A close button and Escape close it.
- **Text lists out of the wide view.** In the wide 3D view the lists «Il percorso» (text timeline), «Esperienza», «Formazione», «Ricerca e pubblicazioni» are not shown: their entries live in the panels. They stay in the page source and come back with «Leggi come testo», below the threshold, and without JS (CHI3D-5).
- **Below the first screen.** The rest of «Apertura» in a reading column of about 35rem; the lens intro sentence (`LENTI_INTRO`) as the first paragraph after it (proposal: it explains the scene the reader has just seen); then Competenze, Certificazioni e corsi, Progetti, Lingue, Fuori dal lavoro, Contatti on the full width of the layout (64rem), in a grid of up to three columns.
- **Photo (every width).** Cropped from the bottom to the shoulders (3:4, top-anchored), width unchanged (6.5rem); the text flows beside it for its height and continues below (float).
- **Justification (every width).** Long paragraphs only: «Apertura», «Fuori dal lavoro», summaries in the panels and in the lists, the certification summary. `text-align: justify` with `hyphens: auto` (the page is `lang="it"`). Lists, headings, short lines and meta lines stay left-aligned.
- **Name.** `NOME` = «Luca Gagliano» (`src/data/chi/testi.ts`). Signature line and photo alt text unchanged.

Out (explicitly):
- New texts or entries: none; the panels show only existing data.
- Any change below the threshold other than photo, justification and name.
- The 3D face model of the photo (postponed by the author on 2026-12-13).
- Other pages.

## Acceptance criteria

| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| CHI4-1 | Wide view: at 1280×900 and 1440×900 the stage is visible without scrolling: its top is under the site header and its height is ≥ 70% of the viewport | visual spec measures `getBoundingClientRect()` | PASS | 2026-12-26, Test run 52014367207 (commit 0e90a91) and ROADMAP row |
| CHI4-2 | The stage has no border or outline at rest, and its pixels fade to the background towards the left and right edges (mask present; the edge columns equal the page background) | visual spec reads computed styles; pixel check on the screenshot | PASS | 2026-12-26, Test run 52014367207 (commit 0e90a91) and ROADMAP row |
| CHI4-3 | Focus stays visible on the chosen entry with keyboard (ring and lit entry), contrast ≥ 3:1 | visual spec + `check-contrast.mjs` row | PASS | 2026-12-26, Test run 52014367207 (commit 0e90a91) and ROADMAP row |
| CHI4-4 | Every entry of the model opens a panel with only its own data, tied by a tether; Escape and the close button close it | visual spec iterates all entries and compares the card to `voci.yaml` | PASS | 2026-12-26, Test run 52014367207 (commit 0e90a91) and ROADMAP row |
| CHI4-5 | In the wide 3D view the four text lists are hidden; with «Leggi come testo», below the threshold, and without JS they are shown unchanged (CHI3D-5) | `chi3d.spec.ts` / `chi.spec.ts` cases | PASS | 2026-12-26, Test run 52014367207 (commit 0e90a91) and ROADMAP row |
| CHI4-6 | Header over the scene: photo, name, signature, first paragraph of «Apertura»; lens wheel and texts bottom left; no overlap between header, wheel, card and pad at 1280×900, 1440×900, 1600×1000 | visual spec checks bounding boxes pairwise | PASS | 2026-12-26, Test run 52014367207 (commit 0e90a91) and ROADMAP row |
| CHI4-7 | Below the first screen: rest of «Apertura» (≤ 36rem), `LENTI_INTRO`, then the other sections in a grid of up to 3 columns within 64rem | visual spec | PASS | 2026-12-26, Test run 52014367207 (commit 0e90a91) and ROADMAP row |
| CHI4-8 | Photo: 3:4 crop from the top, width 6.5rem, text beside and below it, at every width | visual spec (computed size, `object-position`, a text line beside and one below the photo) | PASS | 2026-12-26, Test run 52014367207 (commit 0e90a91) and ROADMAP row |
| CHI4-9 | Long paragraphs justified with `hyphens: auto`; lists and headings left-aligned | visual spec reads computed `text-align`/`hyphens` per block | PASS | 2026-12-26, Test run 52014367207 (commit 0e90a91) and ROADMAP row |
| CHI4-10 | The heading reads «Luca Gagliano» | `grep` on `dist/chi/index.html` + visual spec | PASS | 2026-12-26, Test run 52014367207 (commit 0e90a91) and ROADMAP row |
| CHI4-11 | CHI3D-1…12 still hold (except where this spec changes them: stage size and frame); in particular ≥ 45 fps per lens on the runner with the larger stage | CI `visual` green, fps log | PASS | 2026-12-27, Test run 52018303841, two attempts (see Findings) |
| CHI4-12 | No horizontal overflow 320–1600 px in the 3 themes; axe 0 violations; Lighthouse accessibility ≥ 95 | `chi.spec.ts` (CHI-8/9), Lighthouse | PASS | 2026-12-26, Test run 52014367207 (commit 0e90a91) and ROADMAP row |
| CHI4-13 | Visual references regenerated on the runner | CI `visual` green | PASS | 2026-12-26, Test run 52014367207 (commit 0e90a91) and ROADMAP row |
| CHI4-14 | The author approves the result in the 3 themes | dated finding | PASS | 2026-12-27, see Findings |

## Risks
- **Fluidity (CHI4-11).** A full-viewport stage is about 2–3× the pixel area of today's stage (585×575 px at 1440). Paint cost grows with it; Cammino already had a thin margin on the runner (46.1 fps minimum). If it fails, options go to the author (smaller scene area, lower detail at rest, or the measure).
- **Justification in narrow columns.** Even with hyphenation, justified text below about 30 characters per line opens gaps; on phones it is applied only to long paragraphs as decided.

## Constraints
- Language: agent-facing files in English; human-facing text in Italian.
- Never invent content, relations or data: stop and ask the author.
- Honesty rule (CHI3D): a geometric property encodes only time, duration or concurrency.
- Technical claims anchored to files/lines or sources.

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades. Merged only on the author's explicit request. The site goes back online (removing `OFFLINE`) only on the author's request.

## Findings log (append-only, dated, never revisionist)
- 2026-12-26: Spec drafted by the agent from the author's six requests, the wireframes A/B and the answers quoted above. Awaiting approval.
- 2026-12-26: Approved by the author on the decision card, option «Approvo, frase dopo il racconto» (the spec as written, with `LENTI_INTRO` right after the story).
- 2026-12-26: Implementation notes. (1) To keep the page from opening as a column and then jumping into the scene, one inline script marked `data-cx-early` picks the wide 3D layout before the first paint (same test as `chiLenti.ts`); `scripts/chi-dist.mjs` (CHI-7) now allows exactly that one, with a negative test. (2) CHI3D-2 said the wheel sits beside the stage, never over it; this spec puts it over the scene, bottom left: the `chi3d.spec.ts` assertion now checks it lies inside the first screen, and CHI4-6 checks it never overlaps header, switch, list, card or pad. (3) The header has a soft veil of the page colour behind its text, so the scene passing under it never cuts the lines. (4) With nothing chosen, the focused scene shows a thin dashed inset line (WCAG 2.4.7); once an entry is chosen the ring replaces it. (5) The card's kind names come from `KIND_LABEL` in `testi.ts`, one word per `kind`.
- 2026-12-26: CHI4-11, local fluidity at CPU ×6, 1280×900 (`fps.spec.ts`, CHI3D-9). Before the change (main): Orbite 56.5, Strati 58.0, Cammino 55.0 fps. First version: 42.1 / 40.3 / 47.1. Without the mask: 47.8 / 49.6 / 54.1. With the mask on its own compositing layer (`will-change: transform` on the drawing), three runs: Orbite 49.0–50.6, Strati 48.6–51.1, Cammino 47.6–48.6. Local numbers only: the runner decides.
- 2026-12-26: CHI4-11 on the runner (workflow «Update visual references», run 51993835704, commit eecc275): Orbite 47.6, Strati 46.6, Cammino 42.3 fps at CPU ×6. Cammino fails (< 45), so the references were not regenerated. Options sent to the author (smaller drawing, mask only at rest, simpler Cammino while moving, or the measure); design unchanged until the answer.
- 2026-12-26: CHI4-11, second runner measure on the same commit eecc275 (workflow «Test», job `visual`, run 51993812759): Orbite 45.1, Strati 44.6, Cammino 33.0 fps. Strati and Cammino fail; the chi and chi3d references also differ, as expected before regeneration.
- 2026-12-26: Author: «la scena delle Orbite deve sempre partire accanto al testo, a destra, in modo che sia più visibile». Orbite now starts in the span right of the header text (with the fade kept free at the right edge), and is drawn smaller where that span is narrow; Strati and Cammino unchanged. The author chose «Rivedere la soglia o la misura» on the fluidity card; before asking for numbers, a temporary measurement-only spec (`fps-chi-sample.spec.ts`, no assertion) repeats the CHI3D-9 scenario five times per lens at CPU ×4 and ×6 on the runner. Note: CI runs Playwright with its default workers, so fps tests share the runner with other tests, a likely source of spread. Main baseline on the runner (CHI3D-9, before CHI4): Orbite 52.1–58.5, Strati 54.5–59.0, Cammino 44.1–55.5 (runs 50275826464, 50276816771, 50312258685, 50353995095, 50408536700); Cammino already failed once on main (44.1). Local five-run sample after the Orbite move, median (min–max): ×4 Orbite 47.8 (46.1–49.6), Strati 49.6 (45.3–50.1), Cammino 47.5 (46.1–48.5); ×6 Orbite 46.6 (42.6–48.0), Strati 48.6 (48.1–50.1), Cammino 46.1 (45.0–46.1).
- 2026-12-26: CHI4-11, runner sample (Test run 51995277294, commit d041a95, five runs in sequence per lens, median (min–max)): ×4 Orbite 52.6 (51.5–53.6), Strati 53.5 (53.1–54.1), Cammino 50.0 (49.0–51.0); ×6 Orbite 52.0 (51.6–52.6), Strati 51.6 (51.1–52.0), Cammino 48.5 (46.5–49.6). In the same job the single-run CHI3D-9 test passed (52.0 / 52.6 / 47.6). Single-run CHI3D-9 Cammino on this branch so far: 42.3, 33.0, 40.3, 38.7, 47.6 (runs 51993835704, 51993812759, 51994654922, 51994697850, 51995277294). Reading: within one quiet stretch the spread is about 3 fps; between single runs it is up to 15 fps, larger than any option on the drawing; ×4 versus ×6 changes little (1.5 fps on Cammino).
- 2026-12-26: CHI4-11, second runner sample (Test run 51996097307, commit b618ec1), median (min–max): ×4 Orbite 52.5 (51.5–53.1), Strati 52.0 (51.6–52.1), Cammino 50.1 (49.1–50.6); ×6 Orbite 51.1 (50.7–51.6), Strati 52.0 (51.1–52.1), Cammino 49.6 (48.5–50.0). Single-run CHI3D-9 in the same job: 50.5 / 51.1 / 47.6.
- 2026-12-26: Author's choice on the measure: «Mediana di 5 prove, CPU ×6». CHI3D-9 in `fps.spec.ts` now runs its scenario five times per lens in fresh pages and asserts the median ≥ 45 fps; threshold and CPU rate unchanged. The temporary `fps-chi-sample.spec.ts` is removed. Local check (3 workers in parallel): medians Orbite 45.6, Strati 46.0, Cammino 45.0; the runner decides.
- 2026-12-26: CHI4-11 with the median of 5 (Test run 52013267792, commit cf2a462): Orbite 43.3 (37.4–44.3), Strati 45.2 (44.1–46.1), Cammino 38.7 (37.9–39.7); Orbite and Cammino fail. The log timestamps show the Orbite and Strati tests running at the same time on the runner's two workers (their runs interleave), while the earlier samples ran as one long test late in the job. So the spread comes from tests running in parallel with the measure, and a median does not remove it. Back to the author: measuring in isolation (fps tests alone, one worker) would be a change for every fps test of the site.
- 2026-12-26: Measurement setup (coordinator's call, reversible, on the draft PR; stated in the PR description for the author): a Playwright project `fps` holds `fps.spec.ts`, excluded from `built`; CI runs it in its own step with `--workers=1` after the other tests; «Update visual references» skips it. Threshold 45 and median of 5 unchanged. If a lens still fails alone, it is a cost of the drawing, not of the measure.
- 2026-12-26: CHI4-11 measured alone (Test run 52014367207, commit 0e90a91, fps project with one worker after 271 other tests): medians Orbite 52.0 (51.5–52.6), Strati 51.6 (51.1–52.6), Cammino 48.6 (48.5–49.1); the whole run is green. Lighthouse 12.8.2 accessibility 100 at 1280×900 (desktop, local build). CHI4-1…13 PASS; CHI4-14 waits for the author.
- 2026-12-26: CHI4-11 measured alone again (Test run 52015574115, commit a7e52a6, docs only): Orbite 45.6 (45.0–45.6), Strati 46.1 (45.5–47.1), Cammino 43.0 (41.8–44.0). Cammino fails alone: per the coordinator, a cost of the drawing, not of the measure. CHI4-11 back to NOT-DONE. Local split of the CHI3D-9 scenario (CPU ×6, five runs, median): the camera flight to an entry runs at 57–60 fps in every lens; the 650 ms lens defocus that follows (SVG Gaussian blur on the full-screen figure) runs at 22–27 fps. The defocus is where the frames go.
- 2026-12-26: Measured effect of the defocus (local, CPU ×6, the CHI3D-9 scenario, five runs, median, paired with the unchanged page in the same session): Cammino 43.6 / 43.1 with the blur, 49.5 / 48.7 without; Orbite 46.1 → 55.0; Strati 45.5 → 55.5. Without the blur each lens keeps its own entrance movement and fade (spin, settle from above, step sideways). Tried and dropped: the edge fade off during the defocus (no gain: 45.0 / 46.5 / 43.6), a filter region of 100% instead of 130% (no clear gain). Recommendation to the author: on /chi/ drop the Gaussian blur of the lens change and keep the movement; this changes CHI3D-3 («una sfocatura diversa per lente»), so it is the author's call.
- 2026-12-26: Author: «Sì, togli la sfocatura». On /chi/ the lens change keeps each lens's entrance movement and fade, without the Gaussian blur (the examples page keeps it). CHI3D-3 changed accordingly in `chi3d.spec.ts` (movement per lens, no filter; none with reduced motion). Local, fps project alone: Orbite 54.5, Strati 55.0, Cammino 46.5 (median of 5).
- 2026-12-27: Author, after comparing this version with a parallel one from another session (branch `claude/chi4-layout-alt-1798311946`, not merged): «tieni la #51 e aggiungi l'elenco dei corsi nella scheda». The panel of a course or certificate entry now lists its items as the page does (CHI-16): grouped by area, one line each with its link and `<time>`, in the same order (`views()` in `timeline.ts`); the list scrolls inside the panel. New test in `chi4.spec.ts`: the Claude Academy panel matches the page's 4 areas and 17 lines, every line has a verify link and a date, an entry without items has no list.
- 2026-12-27: CHI4-11 on the runner without the blur (Test run 52018303841, commit af952d9, fps alone, two attempts of the same job), medians: Orbite 58.5 / 57.0, Strati 58.5 / 58.0, Cammino 56.0 / 53.6 fps; both attempts green (271 + 11 tests). CHI4-1…13 PASS; CHI4-14 waits for the author.
- 2026-12-27: CHI4-14. The author, on the screenshots in the 3 themes (Orbite, Cammino and course panels, Strati, phone): «Temi approvati, procedi». CI green on aea8011 (Test run, 272 + 11 tests; fps medians 58.0 / 57.5 / 54.1).
- 2026-12-29: CHI6 moved Competenze, Certificazioni e corsi, Progetti, Lingue and Fuori dal lavoro to `/chi/oltre/` (author 2026-12-28) and CON moved the contacts to `/contatti/`: below the story only the «Oltre il percorso» section is left, so the CHI4-7 test now requires 1 to 3 columns instead of 2 to 3, and the block below the story is one column of 35rem (no grid). The rule «within 64rem, ≤ 3 columns» still holds.
