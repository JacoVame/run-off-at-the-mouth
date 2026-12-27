# Phase spec: CHI5 · «Strati» as a cut geological block

Status: APPROVED by the author on 2026-12-27 («Approvato»); implementation in progress   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-26

## Objective (one sentence)
The «Strati» lens on `/chi/` becomes a geological block diagram cut on its sides, with one textured rock layer per era and one intrusive body per entry, drawn from the same model as today and at least as fluid.

## Background
- 2026-12-26, the author, with a reference image (origin and licence unknown): «l'immagine che vedi è un esempio più complesso di una sezione geologica. Era questo che avevo in mente per la vista "Strati" perché come è adesso non è particolarmente bella. Puoi riadattarla in modo che somigli all'immagine che ti ho dato?»
- The reference is used as a model of style and structure only. Nothing is traced or embedded: the textures and shapes are drawn from scratch.
- Mockup (not the site): artifact «Strati: prova del blocco geologico», source `/mnt/project-files/strati/prova-strati.html`, screenshots in the same folder. It uses the confirmed model built from `main` (1aabee1), 27 entries and 7 eras.

## Mapping (proposed; every row is the author's call)
| Picture | Data | Why it is honest |
|---|---|---|
| Rock layer, bottom (1995) to top (today) | One era | Thickness = duration, as in CHI3D |
| Plain hatched band between layers | A gap between eras (2004–2005, 2007-02 → 2008-04): the «lacuna» | Shows time with no era instead of hiding it |
| Vertical intrusive body on the faces at constant y | One entry: lane → position across the block, start/end → bottom/top | Height = duration; it crosses layers only if the entry crossed eras |
| Body cropping out on the top surface | An entry with no end (still going) | «Reaches today» |
| Gentle shared undulation of all boundaries (toggle in the mockup) | Nothing (decoration) | Every boundary moves by the same fraction t, so each layer keeps its thickness proportional to its era at every point |
| Grass texture on top, era textures on the faces | Nothing (decoration) | Textures distinguish eras; they encode no quantity |

Not taken from the reference, on purpose: the mushroom intrusion that domes the layers above, the folds that change a layer's thickness, the rocky hollow on the top. Each would suggest a relation or a quantity the data does not have (CHI3D constraint: «a geometric property encodes only time, duration or concurrency»).

## Decisions needed from the author (before any code)
- D1 · Undulation: shared undulation as in the mockup, or flat layers. The CHI3D honesty rule says «the drawings do not show folds»; the shared undulation keeps proportions but reads as a gentle fold.
- D2 · A closed block: on 2026-12-13 the author asked for layers «indefinite in larghezza e lunghezza, non confinate in un parallelepipedo». The reference is a cut block. This spec assumes the new request supersedes that decision; confirm.
- D3 · Palette: natural rock tones in all 3 themes (mockup), or tones derived from each theme.
- D4 · Entries as bodies: with this data most entries are short, so most bodies read as pods inside one layer; only `tecnico-it-famiglia` (2000–2007) and `corsi-visione` (2003–2007) cross several layers like the dikes of the reference. That is the data; no entry is lengthened.
- D5 · Projection: this lens becomes orthographic (the other lenses keep focal 4200). It is what makes the fluidity possible (see Technique).
- D6 · The lens sentence in `testi.ts` mentions «pieghe, faglie e a volte un fossile»: keep it as a metaphor, or rewrite it (the author's text).

## Technique (measured on the mockup, 2026-12-26)
Measured locally, headless Chromium, CPU ×6, 1280×900, continuous rotation, rAF intervals over 3 s; the mockup, not the site:
- Per-frame redraw of every face as SVG paths, textures as patterns with a per-frame `patternTransform` (the current Strati technique): 28–32 fps; without textures 35–42 fps. Profile: `setAttribute` (path parsing) and paint dominate, as in CHI3D-9.
- Faces drawn once in face-local coordinates and placed by one affine `transform` per visible face per frame (exact with an orthographic camera); textures as `userSpaceOnUse` patterns inside the face group, so they follow at no cost; only the top surface (≈ 400 points), the cropping bodies and the labels are recomputed: 56–58 fps, with and without textures.
Alternatives considered: Canvas 2D (fast textures, but hit-testing, focus and the visual tests would be rewritten, and the engine is SVG); WebGL (excluded by CHI3D, «no WebGL and no new dependency»); a static prerendered picture (loses rotation, CHI3D-7). Recommended: the static-face SVG technique.
The runner is 1.5–2× slower than the local machine (CHI3D findings): the local number is a strong indication, not evidence. CHI5-6 decides.

## Scope
In: the `strati` branch of `src/scripts/chiLenti.ts` and `strataMorbidi` in `src/lib/chi/shapes.ts` (or a new shape beside it), the lens styles, tests and references. Designed for the CHI4 stage (full-screen, borderless, entry panels): CHI5 starts after CHI4 is merged, on top of it.
Out: the other two lenses; the model and the data (`voci.yaml`, `ere.yaml`); WebGL or any new dependency; the reference image itself.

## Acceptance criteria
| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| CHI5-1 | Same model: one layer per era, one body per confirmed entry, same order as the text timeline | `chi3d.spec.ts` CHI3D-1 stays green; a new count of bodies per era | NOT-VERIFIED | |
| CHI5-2 | Layer thickness ∝ era duration at the block's front corner; body height ∝ entry duration (minimum height stated in code) | unit test on the shape: thickness / duration ratio equal across eras within 1% | NOT-VERIFIED | |
| CHI5-3 | Gaps between eras are drawn as «lacuna» bands, never filled by a neighbouring era | unit test: band list covers [0, 1] with eras and gaps only | NOT-VERIFIED | |
| CHI5-4 | Open entries (no end) crop out on the top surface; no other body does | visual spec: top-surface bodies = entries with no end | NOT-VERIFIED | |
| CHI5-5 | Every body and every layer can be chosen with mouse, Enter, Space and arrows; choosing opens the same panel as CHI4 | `chi3d.spec.ts` CHI3D-6 stays green on this lens | NOT-VERIFIED | |
| CHI5-6 | ≥ 45 fps on the runner (CHI3D-9 rule, CPU ×6) | `tests/visual/fps.spec.ts` strati case, runner | NOT-VERIFIED | |
| CHI5-7 | Contrast: block outline ≥ 3:1 against the background in the 3 themes; labels ≥ 4.5:1 | `check-contrast.mjs` rows | NOT-VERIFIED | |
| CHI5-8 | axe without violations in the 3 themes; Movimento off / reduced motion unchanged | `chi.spec.ts`, `chi3d.spec.ts` CHI3D-3 | NOT-VERIFIED | |
| CHI5-9 | JS budget of `/chi/` still ≤ 40 KB gzip; no third-party request | `check-dist` | NOT-VERIFIED | |
| CHI5-10 | References for Strati, 3 themes × 1280 px, regenerated on the runner | CI `visual` green | NOT-VERIFIED | |
| CHI5-11 | The author approves the result in the 3 themes | dated finding | NOT-VERIFIED | |

## Constraints
- Language: agent-facing files in English; human-facing text in Italian.
- Never invent content, relations or data: stop and ask the author.
- Honesty rule (CHI3D): geometry encodes only time, duration or concurrency; decoration is declared as such in the mapping table.
- Technical claims anchored to files/lines or measurements.

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades. Merged only on the author's explicit request.

## Findings log (append-only, dated, never revisionist)
- 2026-12-26: Spec drafted by the agent from the author's request and the reference image, with an interactive mockup on the real model. Mockup measurements in «Technique». Awaiting decisions D1–D6 and approval.
- 2026-12-26: D1 decided by the author on the decision card: «Ondulazione comune leggera» (shared undulation, every boundary moved by the same fraction t, as in the mockup). D2–D6 still open; spec not yet approved.
- 2026-12-26: The author, after seeing the mockup: «Bella ma gli Strati della mia vita non sono così lineari, aggiungi pieghe e faglie in modo che nel vissuto siano presenti le "cicatrici". I singoli eventi si distinguono per colore ma si adattano alle forme presenti.» This supersedes D1 (shared light undulation) and, for this lens, the CHI3D wording «the drawings do not show folds, faults». Which moments the scars stand for is not yet decided by the author.
- 2026-12-26: Mockup v3. PROVISIONAL scars taken from the data only, with no meaning attached and labelled as provisional on the page: a fault at the start of the first gap between eras (after 2003), a fold at the start of the second (2007-01). Durations rule: a scar at time T moves every boundary older than T by the fraction t/T of its displacement (in each column the older layers stretch or shrink together, in proportion) and every younger boundary rigidly (exact thickness); the base never moves. So durations stay exact above a scar and proportional, not exact, below it. Entries are no longer rigid bodies: each is a lens of its kind's colour inside its own time span, as wide as its lane, whose top and bottom follow the deformed layers; open entries crop out on the top. Toggles added for D2 (faded edges) and D3 (theme colours). Local, CPU ×6: 60 fps (faces still drawn once per change and moved by one matrix).
- 2026-12-27: The author on mockup v3: «il colore e la forma degli eventi non mi convince, sembrano più degli stickers appiccicati più che dei "filoni" di materiale o rocce. Inoltre non capisco bene perché molti eventi sono impilati sul lato sinistro della sezione». Cause of the stacking: the model's lanes (`lane`) only separate concurrent entries, so every entry that follows another lands in lane 0, drawn at the left. Horizontal position encodes nothing, so it can be spread without changing the data.
- 2026-12-27: Mockup v4. Each entry is a vein: a textured fill in its kind's colour (laminae, crystal shards, specks), thick in the middle and pinching out into pointed tails, with ragged edges, length 160–300 units by a hash of its id; it stays inside its own time span and follows folds and faults. Placement: chronological order, each vein takes the first position of a golden-ratio sequence across the width where it does not overlap, in x, an already placed entry that overlaps it in time. Open entries reach the top in the middle third of their length. Local, CPU ×6: 59 fps.
- 2026-12-27: Gaps reported to the author: 2004–2005 and 2007-02 → 2008-04 (no entry at all in 2008-01 … 2008-04). The author chose that «Ricerca» starts in 2004 (option 2 of four offered: «Ok per la 2»), which closes the first gap and amends CHI-D7 (the era spanned the papers' dates). `ere.yaml` changed accordingly. The second gap: the author recalls the TILab project ending in January 2008 and a job in Milan, which conflicts with the confirmed Italtel entry (Torino, 2008-05 → 2010-09) and with no Milan entry; the author will verify («per il periodo tra 2008 e 2010 devo verificare»). Nothing changed there.
- 2026-12-27: The author sent a recap of 2006–2011 («Usa queste info»). Applied to `voci.yaml`: Firstel place «Milano»; two new entries as `da-verificare` (hidden until the author confirms, CHI-14): `ricerca-cometa` (2006-11 → 2007-04) and `italtel-master` (2007-05 → 2008-07); a comment on the Italtel start (2008-05 vs 2008-09 in the sources). Not applied, as the recap itself advises: the TILab assignment (a client through Italtel, start 2009-05 or 2009-07, end 2010-01: not a separate job, and CHI-12 forbids naming clients), the cassa integrazione 2010-01 → 2010-09 (only if the author wants it shown), era boundaries, and any scar placed on these events. The recap's private mail links are not copied anywhere.
- 2026-12-27: Author's answers: COMETA is the same research as `ricerca-archeologia` («La stessa»): the separate entry is removed, `ricerca-archeologia` gets org «COMETA / Università degli Studi di Palermo» and ends 2007-04 (start kept at 2006, the papers' year). Italtel starts 2008-09 («Settembre 2008»); the cassa integrazione is shown («Si») as a second Italtel role, 2010-01 → 2010-09, after the developer role 2008-09 → 2010-01 (no day-level dates: the month of the client project's end is shared). `italtel-master` stays `da-verificare` (not yet confirmed). The era «Gli anni di Flex e Silverlight» still starts 2008-05: era boundaries are the author's call.
- 2026-12-27: The author confirmed `italtel-master` («confermo») and moved the start of the era «Gli anni di Flex e Silverlight» to 2007-05 («Maggio 2007»). The only gap between eras left is 2007-02 → 2007-04 (Ricerca ends 2007-01, the research entry 2007-04).
- 2026-12-27: The author extended the era «Ricerca» to 2007-04 («Si allunga»): no gap between eras is left. The «lacuna» bands of the mapping (CHI5-3) remain as a rule for any future gap.
- 2026-12-27: The author named the moments of the scars. Placed by date only, with no text anywhere: a fault at the end of the degree (2003-12), a fold over the cassa integrazione role (from 2010-01), and, as the author's optional addition, a fault at the end of Firstel (2011-06). The provisional placement is retired. Open: whether each scar stays unlabelled or carries a text, and the author's words for it if so. Mockup v5, local CPU ×6: 56 fps.
- 2026-12-27: The author asked for scar texts with a sense of mystery that do not state the facts, and approved these drafts («Ok così»). Fault 2003-12: «Qui la roccia si è spezzata. Per un tempo che nessuno ha misurato non si è depositato nulla.» Fold from 2010-01: «Una spinta lunga mesi, senza rottura: gli strati non si sono spezzati, si sono piegati.» Fault 2011-06: «Uno strappo deciso: oltre questa linea il terreno scorre in un'altra direzione.» In the lens each text is shown with its month, and the fold gets its own hover target.
- 2026-12-27: D2 decided by the author: faded edges («Bordi sfumati»), the radial mask of the mockup; the cut faces stay, but the block fades out instead of ending on hard edges. D3 decided by the author: theme colours («Colori del tema»). D6: the author asked the agent to write the lens sentence. Proposed `frase`: «Un geologo legge il tempo in un blocco di roccia: dal basso verso l’alto, strato dopo strato. Dentro corrono filoni di materiali diversi e, dove la vita ha spinto o strappato, restano pieghe e faglie.» `riga` unchanged. Pending the author's OK on the sentence and approval of the spec.
- 2026-12-27: The author approved the proposed sentence and the spec («Approvato»). D1–D3 and D6 decided by the author; D4 and D5 stand as written.
- 2026-12-27: Implementation. Geometry in `src/lib/chi/blocco.ts` (pure, tested in `tests/chi.test.ts`, «CHI5-1…4»); drawing in the `strati` branch of `src/scripts/chiLenti.ts`; theme colours as `--st-*` tokens in `src/styles/tokens.ts`; scar texts in `src/data/chi/testi.ts` (`CICATRICI`). Differences from the mockup, each measured or forced by the page: (1) every scar displacement is zero at the corner (0, 0), so there each band is exactly as thick as its era is long, which is what CHI5-2 checks; (2) at its centre each vein fills exactly its own time span (at least `MIN_VEIN`, about four months), so its height there is its duration; (3) «open» means still going (`end: oggi`): the entries with no end in the data are single-date events (publications, a diploma, a certificate) and do not crop out; CHI5-4 reads «open» this way; (4) the faded edges are a veil of the page background over the block's box instead of an SVG mask: locally at CPU ×6 the mask took the flight from about 62 to about 46 frames in 1.3 s (trace, 4 runs each); (5) during a camera flight the textures give way to their flat colours (one class on the stage; fps spec median 50.7 with it, 47.1 without, locally); (6) the era labels on the block's edge are kept on the examples page only: on /chi/ that side holds the header and the lens texts, and an era is named on hover or choice; (7) the fold has its own hover target: the surface of its time, dotted on the faces. The scars are reachable by pointer only; their texts are also read in the live region when one is clicked.
- 2026-12-27: Local evidence (not the runner): `npm test` 99/99; `chi.spec`, `chi3d.spec`, `chi4.spec` 24/24; fps spec «chi · strati» median 50.7 fps (min 47.1) at CPU ×6; `check-contrast` OK with the CHI5 rows; `check-dist` OK, JS max 22.61 KB gzip. The full visual suite fails locally only on screenshots (references come from the runner) and on three tests that pass when run alone.
- 2026-12-27: Runner, run 52145106116 (f5e08d8): fps «chi · strati» median 57.5 (min 57.5, max 58.0) at CPU ×6; `visual` failed only on the six expected screenshots of /chi/ (page and Strati, 3 themes). References regenerated on the runner (446373f, run 52145114881).
- 2026-12-27: Two corrections after looking at the labels: they wrap and never lie under the header's text; layers and scars, until now reachable by pointer only, are walked in time with Up/Down (CHI5-5 asks for keys on every layer). Choosing a layer or a scar shows its label and reads it in the live region; the card stays for entries, as in CHI4. New browser tests «CHI5-1/4» and «CHI5-5» in `chi3d.spec.ts`.
