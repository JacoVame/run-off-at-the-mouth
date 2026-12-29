# Phase spec: LEGGI4 · The Leggi brain: outer shape with its lobes, neurons instead of cubes

Status: DONE 2026-12-29 (look chosen and result approved by the author)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-29

## Objective (one sentence)
On `/leggi/` anyone recognises a human brain at first sight (outer shape, tinted lobes, sulci, seen in profile), the articles are neurons, and the scene still works with 300 of them.

## Background: the author's words
- 2026-12-29: «Il cervello è poco spazioso e/o i cubi sono troppo grandi. Il modello scelto è bellissimo, ma ho visto che solo un occhio umano attento nota la forma. Lasciando quello che c'è adesso, quanto ci costa aggiungere una shape esterna con la forma classica di un cervello umano + ingrandire tutto e rendere i cubi più piccoli? Sarebbe anche meglio se in questa scena i cubi fossero sostituiti da dei neuroni.»
- 2026-12-29, on the first stills: «Verifica se puoi far notare di più i lobi del cervello - intendo la forma esterna - in questo modo anche il visitatore più ingenuo può capire cosa ha davanti. Lascia il tutto com'è, aggiungi solo questo "particolare" se possibile. I neuroni sono perfetti.»
- 2026-12-29, on the second stills (`/mnt/project-files/cervello/lobi/`): «Scelgo la 3 ma correggi i colori. Valuta la diffusione e la densità dei neuroni nel caso (probabile al 70%) in cui aumentino (immagina 300 saggi/articoli).» Variant 3 = lobes tinted and outlined, profile view, sulci as grooves.

## Scope
In: `scripts/brain/build_brain.py` (asset format BRN3), `src/lib/{brain,neuron,outline}.ts`, `src/scripts/leggi3d.ts`, `src/pages/leggi/index.astro`, theme tokens for lobes and neurons, contrast check, tests, references.
Out: card, tether, search, list view, gestures, view pad; every other page; the `OFFLINE` file; new dependencies in the site.

## How it is made
- **Outer shape**: the union of the BodyParts3D brain meshes (same official zip as LEGGI3) as 1 mm voxels, closed by 7 mm so the sulci and the cuts between regions fill up, then marching cubes and simplification to 2 400 faces. Each face takes the lobe of the nearest atlas surface; patches under 1.2% of the faces join the lobe around them.
- **Known approximation**: the atlas has no superior temporal gyrus and no orbital gyri (LEGGI3). There the closing bridges the gap and the border between lobes is the nearest-surface one, not an anatomical measurement.
- **Sulci**: centre lines of the concave strips of the real surface, drawn in the page's background colour, only where they face the reader.
- **Per frame**: the hull is drawn into a small grid with a depth buffer (170 cells at rest, 105 while moving), then each lobe and the whole outline are walked and smoothed (`src/lib/outline.ts`).
- **Neurons**: a schematic drawing, not a traced cell: a body, one long dendrite towards the centre, five short ones. Colour = level, as for the cubes.
- **Start view**: profile (azimuth −10°, tilt 70°); rotation and limits unchanged.
- **Colours**: viola: the occipital lobe leaves the violet of the cerebellum for a blue. Ambra: darker neurons, plum cerebellum. Every neuron colour ≥ 3:1 on the background and on every tinted lobe.

## Many articles (evaluated at 100 and 300)
| | 11 (today) | 100 | 300 |
|---|---|---|---|
| Clark-Evans ratio (1 = random, > 1 = more even) | 1.73 | 1.56 | 1.46 |
| Nearest pair, world units (brain radius 200) | 100 | 44 | 28 |
| Neuron size | 1 | 1 | 0.77 |

- **Places**: 600 fixed places in farthest-point order inside the outer shape. A new article takes the next place and moves no other. The first 11 are the ones the author approved. Beyond 600 articles the list must be extended (`CELLS` in the script).
- **Size**: in proportion to the mean spacing once it falls under what the dendrites need (from about 140 articles).
- **Clutter**: in projection the places overlap, most of all in the middle where the brain is thickest. Above 40 articles only the nearest half, 90 at most, keeps its dendrites; the others are bodies that fade with depth. So the drawing at 300 is about as busy as at 180.
- **Choosing**: a click or tap takes the nearest neuron within 24 px, the front ones first, so no body has to be hit exactly. On a phone the bodies are about 16 px apart at 300: search, list and zoom stay the main way to a precise article.
- **Fluidity**: above 40 articles the neurons are plain discs while the view moves.

## Acceptance criteria
| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| LEGGI4-1 | Asset rebuilt byte-identical by the committed script; outer shape closed, facing outwards, one atlas lobe per face | script twice + `cmp`; `tests/brain.test.ts` | PASS | two runs identical: cervello.bin sha256 3e7d8c297047…, brain-cells.json 0b907f85f4c4…; `brain.test.ts` LEGGI4-1 |
| LEGGI4-2 | In the start view frontal, parietal, temporal, occipital lobe, cerebellum and brainstem are each seen, tinted and outlined; one closed outline; sulci drawn | `brain.test.ts`, `leggi4.spec.ts` | PASS | six lobes seen: frontal 43%, parietal 30%, temporal 16%, cerebellum 5%, occipital 3%, brainstem 3% of the profile; one closed outline, 83 sulcus strokes, [run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52468826243) |
| LEGGI4-3 | Touching lobes differ by ≥ 0.1 in OKLab; lobe outlines and neurons ≥ 3:1, neurons also on every tinted lobe, in the 3 themes | `brain.test.ts`, `check-contrast.mjs` | PASS | closest touching lobes 0.119 viola, 0.105 corallo, 0.111 ambra; every contrast row ≥ 3:1, [run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52468826243) |
| LEGGI4-4 | One neuron per article, inside the outer shape, places fixed; the first 11 are the approved ones; Clark-Evans ≥ 1 with 11, 60, 300 | `brain.test.ts` | PASS | Clark-Evans 1.73, 1.64, 1.46; 600 places inside the hull; first 11 unchanged, [run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52468826243) |
| LEGGI4-5 | Panels, rotation, search, keyboard, axe as before: the existing Leggi tests stay green; the outer shape is whole from 320 to 1600 px | `leggi*.spec.ts`, `f4f.spec.ts` | PASS | `leggi*.spec.ts`, `f4f.spec.ts` green, [run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52468826243) |
| LEGGI4-6 | With 300 articles all are drawn, no overflow, and 20 of 20 taps on the nearest bodies open their own article, at 1280 and 390 px | `leggi4.spec.ts` | PASS | 300 drawn, overflow 0, 20/20 taps at 1280 and at 390 px, [run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52468826243) |
| LEGGI4-7 | ≥ 45 fps at CPU ×6 on the runner, median of 5, selection and 2 s drag, with today's articles and with 300 | `fps.spec.ts`, CI | PASS | PR #68, lowest of three runs: today 54.5 selection, 58.5 drag; 300 articles 50.5 and 53.5; [run 1](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52480613010/attempts/1), [run 2](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52480613010/attempts/2), [run 3](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52483098277). Before it main had failed (findings of 2026-12-29) |
| LEGGI4-8 | `/leggi/` JS ≤ 40 KB gzip, brain asset ≤ 100 KB gzip | `check-dist.mjs` | PASS | JS max 24.11 KB gzip, brain 87.3 KB gzip, [run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52468826243) |
| LEGGI4-9 | Screenshots in the 3 themes at 1280 and 390 px; references regenerated on the runner | CI `visual`; files in the project | PASS | `/mnt/project-files/cervello/leggi4/`; six Leggi references from the runner, `visual` green, [run](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52468826243) |
| LEGGI4-10 | The author approves the result | dated finding | PASS | the author on the stills of the 3 themes and of 11, 100, 300 articles, 2026-12-29: «Ok a tutto» |

## Constraints
- Language: agent-facing files in English; human-facing text in Italian.
- Never invent regions, names or data. The neurons are declared a drawing.

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-29: 600 random candidates with the old minimum-distance picker spread 300 articles badly (Clark-Evans 1.06, nearest pair 13.6). Farthest-point order over 30 000 inner voxels gives 1.46 and 28.4 with the first 11 places unchanged.
- 2026-12-29: local fps at CPU ×6 (median of 5, desktop viewport), after measuring the card once instead of on every frame: today's articles 49.2 selection, 56.5 drag; 300 articles 42.4 and 51.9. This machine is slower than the runner; the runner decides.
- 2026-12-29: the first port of the drawing culled the faces towards the reader and showed the lobes of the far side from inside. Found by comparing with the chosen still; now covered by a unit test on front and back faces and by the share of each lobe in the profile.
- 2026-12-29: the author on the result: «Ok a tutto», asking whether the scene is still 3D. It is: the profile is only the start view; rotation, tilt, zoom and pan are unchanged.
- 2026-12-29: references regenerated on the runner; only the six Leggi ones are kept (the workflow rewrites every reference, also those within the tolerance).
- 2026-12-29: on the runner the selection is the tightest case: 48.1 fps today and 47.5 with 300 articles against a bar of 45 (LEGGI3 had 57.5). Anything heavier added to this scene must be measured first.
- 2026-12-29 (after the merge): LEGGI4-7 failed on main. The runner's speed changes by about 10 fps between runs and the scene had no margin. Medians per run (selection, drag; with 300 articles selection, drag): [52467419239](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52467419239) 48.1, 58.0; 47.5, 57.0 · [52468826243](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52468826243) 54.1, 58.0; 49.6, 57.0 · [52470384143](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52470384143) 45.0, 57.5; 45.3, 50.1 · main [52472356111](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52472356111) 44.5, 53.6; 42.6, 43.1. The evidence given at the merge came from the first two runs; the last run of the branch was already at the bar and was merged because it was green, without reading its numbers. One passing run is not evidence of margin: read every run.
- 2026-12-29: what a moving frame paid for: one group of about 9 elements per neuron (style, layout, paint); lines written as one segment per edge, so shared points twice; `opacity`, which makes one layer per element; attributes rewritten with the same value; a full redraw for a pan. Now, while the view moves, the neurons are drawn in a few common paths, the lines are chained polylines in relative steps, opacity is on fill and stroke, unchanged attributes are not written and a pan is one transform. Threshold, CPU ×6 and median of 5 unchanged.
- 2026-12-29: local comparison with the merged version, alternating the two builds, median of 5 on the selection: 48.4 → 55.8 today, 42.4 → 49.5 with 300 articles. At rest the stills differ from the approved ones by more than 40 levels of 255 in at most 0.004% of the pixels.
- 2026-12-29: RV28A-10 counted 19 frames for a pan step on `/leggi/` where 67 were drawn: it read one character in seven of the scene, and a pan now changes only the digits of one transform. It reads every character now; the bars (≥ 30 with motion, ≤ 2 without) are unchanged.
- 2026-12-29: PR #68 on the runner, medians (selection, drag; with 300 articles selection, drag), with the untouched lens «Sentiero» of `/chi/` as a gauge of the runner's speed: [run 1](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52480613010/attempts/1) 58.5, 58.5; 55.5, 58.0 (Sentiero 54.1) · [run 2](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52480613010/attempts/2) 54.5, 58.5; 50.5, 53.6 (51.5) · [run 3](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52483098277) 55.5, 58.5; 52.1, 53.5 (52.0). The failed run on main had Sentiero at 50.6, so runs 2 and 3 are nearly as slow a runner. Compare that gauge before reading a change of this scene in the numbers.
- 2026-12-29: review of PR #68: the chosen neuron was drawn twice while the view moves, in the common paths and on its own; fixed in 49a91fe, covered by the LEGGI4-5 test on choosing while moving.
