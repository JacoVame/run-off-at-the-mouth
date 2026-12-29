# Phase spec: LEGGI3 · The Leggi sphere becomes a human brain

Status: APPROVED by the author on 2026-12-28 (decision card: «Approvo, con BodyParts3D»); DONE 2026-12-29   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-28

## Objective (one sentence)
On `/leggi/` the wireframe sphere becomes a real human brain in wireframe, divided into its anatomical regions, with one cube per article inside it, spread uniformly at random, while panels, rotation and the 3D scene stay as they are.

## Background
- 2026-12-28, the author (whole-site review, «Pagina Leggi»): «La sfera non mi rappresenta, ho bisogno di una forma molto più vicina al mio modo di vedere le cose; pensavo ad un cervello in wireframe ma diviso in modo dettagliato nelle zone conosciute in biologia; non deve essere una figura simile, ma un vero cervello umano che in trasparenza fa vedere i cubi come sinapsi/neuroni all'interno, per ora distribuiti a caso in modo uniforme, in modo che non si affolli solo una zona» and «Legami con i pannelli, ruotazione, scena 3D devono rimanere come sono».
- Trial (not the site): artifact «Leggi: prova del cervello», source `/mnt/project-files/cervello/prova-cervello.html`; phone stills `A-tre-temi.png`, `B-colore.png`, `C-densita.png`, `D-movimento.png` in the same folder.
- 2026-12-28, the author on the stills: «B2, C2, D va bene» = lines coloured by lobe (B2), medium density (C2), light drawing while the view moves and full drawing at rest (D).
- 2026-12-28, the author on D2–D7: «D2 si, D3 togli, D4 ok, D5 ok, D6 non metterla, D7 ok».

## Source and licence (read in session, 2026-12-28)
- BodyParts3D 4.0, Database Center for Life Science (DBCLS), PART-OF tree, polygon mesh `partof_BP3D_4.0_obj_99.zip` (sha256 `1fba9424c85fafa28ccebf939fd4a6b36cce216f51ae5936f790b0419cccee11`), from https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html.
- Licence page https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html («Last updated : 2025/02/27»): «The license for this database is specified in the Creative Commons Attribution 4.0 International», required attribution «BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International». The OBJ headers still carry the old notice (CC BY-SA 2.1 Japan); the licence page supersedes it.
- CC BY 4.0 also asks to indicate that the material was changed: the site says the model is simplified.
- Regions: the 59 element files of «brain» (FMA50801) in `partof_element_parts.txt`, each assigned to the smallest compound that contains it; names from `partof_parts_list_e.txt` (FMA preferred names). The atlas has NO separate superior temporal gyrus, orbital frontal cortex, frontal pole, thalamus or basal ganglia: those surfaces belong to «subcortex of left/right cerebral hemisphere» and are never labelled with an invented name.
- Alternative considered: Brain for Blender (A. Winkler, FreeSurfer fsaverage with Desikan-Killiany / Destrieux), CC BY-SA 3.0 (share-alike). FreeSurfer fsaverage alone: licence unclear for redistribution, dropped. The atlas choice is D1.

## Pipeline (offline, measured on the trial)
1. Group the 59 elements by region name (53 regions); decimate each region with quadric simplification to a face count proportional to its area (12 000 faces in all, «C2»).
2. Outer surface: a face is outer if at least one of 12 rays (± normal and 5 tilted around each) escapes all regions. Regions with < 10% outer faces (except the hemisphere «subcortex», which fills the gaps of the cortex) are deep structures, not drawn (the trial's optional layer is dropped unless the author asks).
3. Wire = edges of outer faces. Region borders = boundary of each region's outer faces, chained into polylines, simplified (Douglas-Peucker, 0.9 mm) and smoothed (Chaikin ×2); a coarse set (2.2 mm, Chaikin ×1, scraps < 18 mm dropped) is drawn while the view moves.
4. Interior points: uniform samples in the bounding box whose winding number for the union of all regions is > 0.5 at the centre and at the 8 corners of a cube (the cube is whole inside the brain). Fixed seed.
5. Output committed as a binary asset (int16 quantised vertices, uint16 edges) with a JSON header; the site build does not need Python. Script and pinned requirements in `scripts/brain/` (Python 3, trimesh, fast-simplification, rtree, scipy, numpy).

## Drawing (site)
- Same engine, camera, limits and gestures as today (`leggi3d.ts`: AZ 30, TILT 62, tilt 25–75, zoom 0.55–2.8, focal 2600, radius 200 world units = the brain's largest half-extent). The model is turned by a fixed yaw of 105° so that the default view is front-left three-quarters; the camera is unchanged.
- Far half of the lines behind the cubes, near half in front, as the sphere's wireframe. Colours by lobe from theme tokens (B2); lobes from the BodyParts3D PART-OF tree (frontal, parietal, temporal, occipital, insula, limbic, cerebellum, brainstem, diencephalon, white matter), with the parahippocampal gyrus in limbic on both sides (the tree puts the left one under the temporal lobe and the right one under the limbic lobe).
- While a tween, a drag or the wheel moves the view, only the coarse borders are drawn; at rest (160 ms after the last move) the full wire and borders (D). Precedent: CHI3D-9.
- Cubes: interior points taken in a fixed order (oldest article first) with the minimum-distance rule of `ballPoints` (distance relaxes by 10% when nothing fits), so a new article never moves the others.

## Decisions (the author, 2026-12-28)
- D1 · Atlas: BodyParts3D (decision card, 2026-12-28: «Approvo, con BodyParts3D»).
- D2 · Region names on hover: KEPT («D2 si»): mouse only, decorative, hidden from assistive technologies.
- D3 · The frosted-glass disc of the sphere (2026-12-07): REMOVED («D3 togli»).
- D4 · Copy: «Sfera» → «Cervello»; «Gli articoli come cubi dentro un cervello: scegline uno»; view pad noun «il cervello». APPROVED («D4 ok»).
- D5 · Attribution: a small line under the scene and an entry in the colophon credits: «Modello anatomico: BodyParts3D, © The Database Center for Life Science, CC BY 4.0, semplificato». APPROVED («D5 ok»).
- D6 · Lobe legend: NONE («D6 non metterla»).
- D7 · Italian region names as translated by the agent from the FMA names (list in the trial): APPROVED («D7 ok»).

## Scope
In: `src/scripts/leggi3d.ts`, `src/lib/sphere.ts` (or a new `brain.ts`), the Leggi page and its styles, a new binary asset and its build script, tests, references, the colophon credit line (D5).
Out: the card, tether, search, list view, gestures and view pad behaviour (unchanged); shared scroll, selection, translation and header code (thread «Sistemare scroll, audio e Home»); other pages; WebGL or any runtime dependency; the `OFFLINE` file.

## Acceptance criteria
| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| LEGGI3-1 | The asset is rebuilt from the official zip (sha256 above) by the committed script, byte-identical; every region name is a BodyParts3D element name of FMA50801 | script run twice + `cmp`; unit test against the committed name list | PASS | `build_brain.py` run twice on the official zip (sha256 checked), `cmp` identical: cervello.bin sha256 dd533cf1…7341, brain-cubes.json 4aaf0d89…d59; `tests/brain.test.ts` LEGGI3-1 (53 names = BodyParts3D brain elements) |
| LEGGI3-2 | Attribution with title, author, source and licence links and «semplificato» on `/leggi/` and in the colophon (per D5) | `check-dist` rule 14 (colophon checked when built) | PASS | `check-dist` rule 14 on CI: «brain 61.0 KB gzip with attribution» (/leggi/ and colophon), [run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52414894192) |
| LEGGI3-3 | One cube per published article; each cube whole inside the brain (8 corners, winding > 0.5); positions deterministic; adding an article leaves the others in place | unit test on the asset and the picker | PASS | generator keeps a candidate only if centre and 8 corners have winding > 0.5 (`build_brain.py` l. 183-192); `tests/brain.test.ts` LEGGI3-3 (determinism, prefix stability) |
| LEGGI3-4 | Uniform spread: with 60 test cubes the Clark-Evans ratio of nearest-neighbour distances is ≥ 1 (not clustered) | unit test | PASS | `tests/brain.test.ts`: Clark-Evans ratio 1.60 with 60 cubes |
| LEGGI3-5 | Lines coloured by lobe in the 3 themes; near border lines ≥ 3:1 against the background | `check-contrast` rows | PASS | `check-contrast.mjs`: rows «LEGGI3 bordo lobo» all ≥ 3:1 (minimum 3.51 in ambra) |
| LEGGI3-6 | Panels, rotation, scene unchanged: the existing Leggi tests (F4c-54, F4e-5, F4e-6, F4f-2/5/6/10, F4-S) stay green, adapted only from «sphere» to the brain's bounding sphere | `leggi.spec.ts`, `f4f*.spec.ts`, CI | PASS | CI `built` 290 passed, `leggi.spec.ts`, `f4f.spec.ts` green, [run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52414894192) |
| LEGGI3-7 | Coarse drawing while the view moves, full at rest | visual spec on `data-detail` during a drag and 300 ms after | PASS | `leggi3.spec.ts` LEGGI3-7 green on CI, [run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52414894192) |
| LEGGI3-8 | ≥ 45 fps at CPU ×6 on the runner, median of 5 runs: a selection that pans and turns the brain, and 2 s of continuous mouse drag (one-pointer drag pans this scene, as before) | `fps.spec.ts`, CI | PASS | CI runner, median of 5 at CPU ×6: selection 57.5 fps (57.5–58.0), 2 s mouse drag 58.5 fps (58.5–59.0), [run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52414894192) |
| LEGGI3-9 | `/leggi/` JS still ≤ 40 KB gzip; brain asset ≤ 100 KB gzip; no third-party request | `check-dist` | PASS | `check-dist` on CI: JS max 22.88 KB gzip, brain 61.0 KB gzip; `leggi3.spec.ts` LEGGI3-9 same-origin only, [run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52414894192) |
| LEGGI3-10 | axe clean in the 3 themes; Movimento off and reduced motion: no animation, scene still drawn | `leggi.spec.ts` | PASS | `leggi.spec.ts` F4-S3 (axe, 3 themes) and `leggi3.spec.ts` LEGGI3-10 (motion off, reduced motion) green on CI, [run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52414894192) |
| LEGGI3-11 | Screenshots in the 3 themes at 1280 and 390 px, no overflow; references regenerated on the runner | CI `visual` green; files in the project | PASS | `/mnt/project-files/cervello/sito/leggi-<theme>-<w>.png` (6 files, overflow 0 px); references regenerated on the runner (commit 2175f8b, Leggi and colophon kept), CI `visual` green, [run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52414894192) |
| LEGGI3-12 | The author approves the result | dated finding | PASS | the author on the decision card, 2026-12-29: «Approvo, fai il merge» |

## Constraints
- Language: agent-facing files in English; human-facing text in Italian.
- Never invent regions, names or data: what the atlas does not separate stays unnamed.
- Technical claims anchored to files/lines or sources read in session.

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-28: official hosts dbarchive.biosciencedbc.jp and brainder.org were blocked by the session network; the author approved adding them to the environment.
- 2026-12-28: trial fluidity, local headless Chromium, 1280×800, CPU ×6, continuous rotation, median of 3–5 runs: full wire + borders (~10 000 segments) 11.7 fps in SVG, 5.3 fps in Canvas 2D (software raster in headless); coarse borders while moving 46.2 fps; no lines at all 48 fps. This machine is slower than the runner (same day, `fps.spec` Strati: 36.9 fps locally, 59.0 on the runner). Canvas dropped; SVG kept.
- 2026-12-28: the BodyParts3D PART-OF tree misses some inclusions (cerebellum and medulla are parts of «brain» in `partof_element_parts.txt` but not under it in `partof_inclusion_relation_list.txt`); the element file is used as the authority.
- 2026-12-28: first site asset (BRN1, raw int16/uint16) was 102.9 KB gzip, over the LEGGI3-9 budget. Format BRN2 stores the same data as per-axis vertex deltas, uint8 regions and index deltas: 61.0 KB gzip (125 638 bytes raw), same vertices, regions and lines. The BRN2 file written by the script is byte-identical to the BRN1 file transcoded with the script's own encoder.
- 2026-12-28: the credit line sat under the view pad at 390 px and under the bottom card on phones (text contrast 1.0:1 and 3.4:1 in `F4-S3`/`F4c-54a`). It now stops before the pad, has a solid ground, and hides while the card is open on narrow screens (the colophon keeps the full credit).
- 2026-12-28: local `fps.spec` (this machine, same run): LEGGI3-8 selection median 55.5 fps (54.5–56.5), 2 s mouse drag median 58.0 fps (56.0–58.5); CHI3D-9 Strati 56.6 on the same run, so the machine was not slower this time. The runner's numbers are the evidence.
- 2026-12-29: the author approved the result and the merge on the decision card («Approvo, fai il merge»).
