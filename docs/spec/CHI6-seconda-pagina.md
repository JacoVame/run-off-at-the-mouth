# Phase spec: CHI6 · The second «Chi sono» page

Status: APPROVED by the author on 2026-12-28 («Approvo»), with D1 = A and the proposals D2–D5 as written; IN PROGRESS   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-28

## Objective (one sentence)
«Competenze», «Certificazioni e corsi», «Progetti», «Lingue» and «Fuori dal lavoro» leave `/chi/` for a second page, linked from it, shown with one visualization that is neither a classic CV form nor one of the site's existing scenes, built only from data already in the repository and fully readable as text.

## Background
- 2026-12-28, the author's whole-site review, item 8 on «Chi sono»: «"Competenze", "Certificazioni e corsi", "Progetti", "Lingue" e "Fuori da lavoro" vanno in una seconda pagina di "Chi sono" con una visualizzazione diversa e alternativa alle classiche e all'attuale, da creare e decidere». Closing line: «chiedi per ogni dubbio, non inventare».
- Ideas excluded because the site already uses them or other threads are building them: isometric cubes (Home), the concept graph (Esplora), the anatomical brain (Leggi), undulating meshes (Colophon), cosmos and spiral scenes (Orbite), the geological block (Strati), the road with milestones (Cammino). Classic forms excluded: lists, cards grid, skill bars, timelines, tag clouds.
- Trial (not the site): artifact «Seconda pagina «Chi sono»: tre prove», source `/mnt/project-files/chi-seconda/prova-concetti.html`. Three concepts on the real data, the three themes, and one shared text version.

## The data (nothing else is shown)
| Section | Source | Content on main 35f39cb |
|---|---|---|
| Competenze | `src/data/chi/testi.ts` `COMPETENZE` | 6 lines «group: items» |
| Certificazioni e corsi | `voci.yaml`, kinds `corso`, `certificazione` | `corsi-visione` (2003–2007), `mcps` (2011-09), `claude-academy` (2026-10 → 2026-11, 17 items each with area, completion date, verification link) |
| Progetti | `voci.yaml`, kind `progetto` | `noeucompression` (2025 → 2026-08), `gagliano-dev` (2026-11 → oggi) |
| Lingue | `testi.ts` `LINGUE` | 2 entries |
| Fuori dal lavoro | `testi.ts` `FUORI` | 1 sentence |

No skill level, no relation between entries, no date that the data does not hold. The page reads the same model as `/chi/` (`views()` in `src/lib/chi/timeline.ts`), so a new entry appears on both pages without a second copy.

## Concepts (D1 · decided by the author on 2026-12-28: A · Pentagramma)
- **A · Pentagramma (chosen).** Five sections = the five lines of a staff (top to bottom: Competenze, Certificazioni e corsi, Progetti, Lingue, Fuori dal lavoro). Dated entries are notes in time order, one bar per year that has entries (empty years are skipped and the bar is labelled with its year). Undated entries sit in the key signature at the start, «carried through the whole piece». Entries that last are tied notes (open notehead = the end); the Academy courses completed on the same day share a beam. Each line has its own pitch, the real lines of the treble clef (E4 G4 B4 D5 F5, bottom to top): a note sounds only on a click or key press, «Suona» plays the piece; pitch encodes the section, never a level. Why recommended: it is the only concept that uses the dates the data has, it draws on an interest the author wrote (music), and nothing on the site resembles it.
- B · Schedario (not chosen). A library card catalogue: one drawer per section, one card per entry (the drawer label says how many), cards leafed through with tabs or arrows; the front card reads in full.
- C · Cassa tipografica (not chosen). A printer's typecase: one compartment per competence group and per certification entry, sized by its number of entries; one lead sort per entry with its mirrored initial; a sort chosen is set in the composing stick below as a readable line.

## Decisions needed from the author
- D1 · Concept: **A · Pentagramma**, chosen by the author on the thread's card, 2026-12-28.
- D2 · Address and title. Proposal: `/chi/oltre/`, title «Oltre il percorso». Open.
- D3 · Link text from `/chi/`. Proposal: «Competenze, corsi, progetti e altro: [Oltre il percorso](/chi/oltre/)», placed where the five sections were; and a link back «← Chi sono» on the new page. Open.
- D4 · Splitting. The trial splits each «Competenze» line at «:» and «,» (one note, card or sort per item) and the «Fuori dal lavoro» sentence into six interests (Musica, Matematica, Fisica, Astronomia, Varianti degli scacchi, Game design); «PowerShell, più di dieci anni» stays one entry. Proposal: keep the split in the drawing and the author's original lines, unchanged, in the text version. Open.
- D5 · Sound (concept A only): tones only on the reader's action, never on load, through the site's audio volume (`AudioControl`, owned by the thread «Sistemare scroll, audio e Home»). Open.

## Scope
In: the new page and its visualization; removing the five sections from `/chi/` and adding the link (minimal edits: `/chi/` items 1–7 belong to the thread «Riorganizzare la pagina «Chi sono»», the contacts to «Creare la pagina Contatti»); tests; ROADMAP row.
Out (explicitly): any change to the data or to the author's texts; the shared panel scroll, text selection, translation and header code (taken from `main`); the three lenses of `/chi/`; the OFFLINE file.

## Acceptance criteria (each binary, each with a verification command or measurement)

| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| CHI6-1 | The five sections are gone from `/chi/` and `/chi/` links the new page | Playwright: no heading «Competenze», «Certificazioni e corsi», «Progetti», «Lingue», «Fuori dal lavoro» on `/chi/`; the link of D3 resolves to 200 | NOT-VERIFIED | |
| CHI6-2 | The new page shows every entry of the five sections and nothing else | Unit test: the entries drawn equal those of `views()` and `testi.ts` (count and titles); no field outside the data | NOT-VERIFIED | |
| CHI6-3 | The content is readable as text without JS and to screen readers | Playwright with JS off: every entry, date and link present as text; axe: no violations | NOT-VERIFIED | |
| CHI6-4 | Every element of the drawing is reachable with mouse and keyboard and names its entry | Playwright: Tab reaches each mark; Enter/Space and click show the entry's title, date and link | NOT-VERIFIED | |
| CHI6-5 | (rewritten 2026-12-29 at the author's request, see findings) One 7/8 bar for piano, two hands, 90–120 bpm: every entry is one note; dated entries in time order in the right hand, competence groups in the author's order in the left | Unit test: each hand sums to 14 sixteenths, chords within a ninth, hands do not cross, dated entries in time order, 51 notes = 51 entries; Playwright: the pace slider's limits, the loop | NOT-VERIFIED | |
| CHI6-6 | Three themes, contrast and no horizontal overflow at 320, 390, 1280 px | `node scripts/check-contrast.mjs`; Playwright `scrollWidth <= clientWidth`; screenshots in the 3 themes | NOT-VERIFIED | |
| CHI6-7 | Reduced motion and «Movimento» off: no animation; no sound without a reader's action | Playwright with `prefers-reduced-motion` and `data-motion="off"`; no AudioContext started on load | NOT-VERIFIED | |
| CHI6-8 | Build, `check-dist` and the visual tests are green in CI | `npm test`, `npx astro build`, `node scripts/check-dist.mjs`, CI `test` and `visual` | NOT-VERIFIED | |
| CHI6-9 | The author approves the result | The author's words in the thread | NOT-VERIFIED | |

## Constraints
- Language: agent-facing files in English; human-facing text in Italian.
- Never invent content, relations or data: stop and ask the author.
- Shared code from `main` only; `/chi/` edits limited to removing the five sections and adding the link; rebase on `main` before finishing.

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-28: trial of three concepts published as a private artifact; the author chose D1 = A (Pentagramma) on a card in the thread. D2–D5 are proposals, open.
- 2026-12-28 (20:11 Rome): the author approved the spec as written («Approvo»), so D2 (`/chi/oltre/`, «Oltre il percorso»), D3 (link line), D4 (splitting) and D5 (sound only on action) stand as proposed.
- 2026-12-28: implemented. Layout in `src/lib/chi/pentagramma.ts` (pure, `tests/pentagramma.test.ts`), page `src/pages/chi/oltre/[...index].astro`, script `src/scripts/pentagramma.ts`, behaviour tests `tests/visual/chi6.spec.ts`; `/chi/` lost the five sections and got the «Oltre il percorso» section with the link. The CHI-16 and CHI4-4 tests now read the course list on `/chi/oltre/`, where it moved. `visual.spec.ts` gains the `chi-oltre` page; its references and the changed `/chi/` ones are regenerated on CI.
- 2026-12-28: D4 split rule as coded: a competence line splits at «: » and «, »; an item starting with «più di » stays with the item before it («PowerShell, più di dieci anni»). The interests sentence splits at «; », «, », « e », each capitalised. The text version keeps the author's lines unchanged.
- 2026-12-28: an entry still going («oggi», the site) has no end note: its tie runs open to the final barline. A course programme with items (Claude Academy) gives one note per completed item at its own day; the programme itself has no note.
- 2026-12-28: D5 «through the site's audio volume»: there is no volume level on `main` yet (the knob belongs to RV28A, PR #59). Tones play at a fixed gain of 0.16 for now; the RV28A thread was asked how its level will be exposed. Until then this part of D5 is open.
- 2026-12-28: the reading key above the staff (`OLTRE_GUIDA` in `testi.ts`) is the agent's text, adapted from the trial: it is marked BOZZA until the author approves it. `check-dist`'s BOZZA rule covers only `chi/index.html`, so it does not block the build.
- 2026-12-28: on screens from 48rem the staff is drawn at 0.7 of its unit width, so at 1280 px it fits the column; below 48rem it keeps 0.9 and scrolls sideways inside its own box (the page itself does not overflow, CHI6-6).
- 2026-12-28: the RV28A thread answered: its knob keeps the level in localStorage `audio-vol` (0–1, absent = 1) and fires a `site-volume` CustomEvent on window. The tones now read the key and follow the event (gain 0.16 × level, silent at 0). Until PR #59 merges the key is absent and the tones play at 0.16.
- 2026-12-28: references regenerated on the runner (d08d1ff, workflow run 52368324948): the six `chi-oltre` pages are new; the `chi3d` lens references of the dark themes changed only in the faint background glow (diff box from the top of the page, scene and texts identical by eye), because `/chi/` is now shorter; `leggi`/`saggio` changed by a few bytes (anti-aliasing).
- 2026-12-29: merged main (RV28A volume knob, CON, CLW, EX, LEGGI2, LEGGI3). The knob's contract on main matches: `audio-vol` in localStorage and the `site-volume` event (src/components/AudioControl.astro). New test «CHI6-7 · D5» checks silence at 0 and gain 0.16 × 0.5 after the event. CHI4-7 relaxed to ≥ 1 column (finding in CHI4).
- 2026-12-29: references regenerated on the runner after the merge of main (5ffe31d): `chi` (shorter page, one column below the story), `chi-oltre`; `chi3d`, `home`, `leggi` dark-theme files changed in the background glow only, as on 2026-12-28. No change to those pages in this branch.
- 2026-12-29 (07:04 Rome), the author on the staff: «Il pentagramma è animato? In questo modo le note non sarebbero tutte uguali? Vedo la linea Certificazioni vuota, me la spieghi? Per avere una melodia non dovresti considerare anche spazi, pause e accenti?». Answered (not animated; same pitch per line; the course line is empty only in the key signature, its notes are dated). Two cards: «Ritmo più altezze per area», then «Una partitura: un rigo per sezione» (a first card offering ledger positions was withdrawn by the agent: two steps from the course line land on another section's line).
- 2026-12-29: implemented the score. Five staves of five lines, one per section, each with its own voice (wave and octave in `LINES`, naming the section, never a level). Pitch inside a staff: competence group (author's order of the lines, G4 upwards), course area (order of first completion, B4 upwards; entries without an area on G4), middle line for projects, languages and interests (no second dimension in the data). Rests: a multi-bar rest with the number of empty years between two bars (2004–2006, 2008–2010, 2012–2024 → 3, 3, 13). Durations: sound from the entry's length in months on a log scale (`voice()`), ties as before. Accent: the certification (kind `certificazione`), drawn and louder; the first note of each year slightly louder (sound only). «Suona» plays the key signature as quick arpeggios, then the notes with their lengths and the rests. The reading key (`OLTRE_GUIDA`) was rewritten for the score and stays BOZZA. CHI6-5 now reads: the score encodes only section, time order, duration, kind certificazione and group/area.
- 2026-12-29: references for the score regenerated on the runner (73f933f). The `home` dark references went back to their earlier bytes (197 KB ↔ 204 KB across the last two runs): that page is not touched by this branch, so its reference alternates between runs; the threshold (2%) absorbed it in CI so far.
- 2026-12-29 (08:20 Rome), the author on the five-staff score: «Bello, ma ancora posso dirti da ex musicista che non può andare. Potremmo "fondere" alcuni dei pentagrammi (o tutti) per ottenere una melodia, giocando anche con la durata delle singole note, la loro distribuzione nel tempo (la battuta intendo), come scrivere quindi una battuta di una partitura a 2 mani per pianoforte. Ogni sezione verrà evidenziata al passaggio del mouse su una nota, facendo notare di quale fa parte. Una sola battuta, tempo sette ottavi, 90-120 bpm […]. I testi sempre a larghezza massima disponibile o almeno quanto la partitura.» This supersedes the five staves, the bars per year, the rests, the ties and the accents: pitch and duration are now composed music and encode nothing.
- 2026-12-29: implemented (all five sections merged). `src/lib/chi/pentagramma.ts` holds the written bar: D minor, 2 + 2 + 3; Dm7, B♭maj7, passing A, Gm9, F/A, A7sus4, A7; 51 notes = the 51 entries of today's data (21 dated, 22 competences, 2 languages, 6 interests). Which entry a note is follows the data: right hand = dated entries in time order, courses of one day as a chord, interests under the entries that stand alone; left hand = competence groups in order, languages as the basses at the two main harmonies. If the data outgrows the bar the extra entries join the last note of their kind and a Playwright test fails, saying the bar is due a rewrite.
- 2026-12-29: the author's «bpm» is read as eighth notes (♪ = 90–120, start 105; one bar = 4 s at 105): with quarter notes the 32nds would last about 70 ms. Stated to the author, open to correction.
- 2026-12-29: sound: a computed struck-string voice (`src/lib/chi/piano.ts`, no samples, no licence), pedal changed with the harmony, small room, gain 0.45 × site volume. Recorded from the built page: −19.2 LUFS, peak −7.2 dB (the music player's tracks are at −16 LUFS); note onsets measured at 0, 2, 3, 3.5, 4, 6, 7, 8, 8.5, 9, 10 … sixteenths, as written. First version was silent: a convolver refuses a buffer whose rate differs from the context's; fixed. Starting the bar pauses the site's music player.
- 2026-12-29: engraving signs are outlines of the Bravura font (OFL 1.1), in `src/lib/chi/glifi.ts`. The reading key (`OLTRE_GUIDA`) was rewritten again and stays BOZZA.
- 2026-12-29: references for the piano bar regenerated on the runner (e378dd0); ROADMAP text updated.
- 2026-12-29 (10:04 Rome), the author, on the piano bar: turn the melody into something closer to the site's soundtracks, in this order: (1) three more bars, transposed or made with an existing musical method; (2) non-uniform electronic drums in the style of 65daysofstatic; (3) synths, never intrusive, the original melody always prevails; (4) an instrument better suited than the piano. The additions need not appear in the score.
- 2026-12-29: trial, not the site: artifact «Tema in 7/8: prova»; sources, stems and MIDI in `/mnt/project-files/chi-seconda/tema/`. Bars: theme (D minor), sequence a diatonic third up (F major), inversion, retrograde; all keep the rhythm and the 51 notes of bar 1, so each entry keeps its note. Drums: four different programmed breaks with stutters. Synths: pad, pulse, sub bass; melody 10.5–11.7 dB above them at 350–3000 Hz. Instruments to choose from: clean electric guitar, electric piano, vibraphone. All synthesised, no samples. The 15 site tracks as measured (45 s each): mostly minor keys, estimated 78–152 bpm, energy mostly below 500 Hz. Awaiting the author's choice before any change to the page.
