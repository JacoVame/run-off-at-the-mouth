# Phase spec: CHI · Chi sono (CV, timeline, 3D-ready)

Status: NOT STARTED   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-12
Follow-up phases defined here: **CHI3D-S** (research spike: the 3D form) → **CHI3D** (the 3D view; its spec is written only after the author's choice).

## Objective (one sentence)
Publish `/chi/`, the author's «Chi sono» page: a short personal opening, a timeline from 2000 to today and the CV sections derived from the same data, built so that a 3D view of the timeline can be added later without touching the data or the 2D page.

## Context
- Author's request (2026-12-12), verbatim: «pagina "chi sono" per gagliano.dev, ma in un ADR per la sessione su code nel mio profilo non qui. Rendila armonica, aggiungi le sezioni del CV e una timeline dei miei progressi, includi ricerca e considera che ho subito lavorato in ambienti informatici già nel 2000 come tecnico IT nell'azienda di mio padre (non riportato nel CV). Il piano deve prevedere la possibilità di visualizzare la timeline in 3D con una forma ancora da decidere/ricercare.»
- `docs/ARCHITETTURA.md` §3.1 already reserves `/chi` («la tua mente senza spaventare: breve, personale, con il codice di condotta dei commenti»), and F4-C (ROADMAP) decided that the personal text goes to `/chi`. The 2026-12-12 request widens the page: it now also carries the CV and a timeline. The comment code of conduct belongs to F3 (open decision CHI-D11).
- The texts are signed «Jacob Vame» (decision D-E, 2026-12-01; `src/lib/license.ts`, `scripts/check-dist.mjs`). A page that tells the author's CV must say how the real name relates to that signature (CHI-D1). This phase does not change D-E.
- «Armonica» is read in two ways, both to be approved by the author: the page uses only the site's existing visual vocabulary (tokens, typography, the isometric cube), and the CV is not a separate document pasted in: CV and timeline are two views of one dataset (ADR-CHI-1).
- Reusable parts:
  - `src/layouts/Base.astro` (layout, footer);
  - `src/styles/tokens.ts` (`face1..3`, `cube.*`, three themes);
  - the approval gate `COLOPHON_APPROVED` / `DOC_APPROVED` (`src/lib/colophon.ts`, `src/lib/doc.ts`), enforced by `scripts/check-dist.mjs`;
  - the SVG isometric engine `src/scripts/engine3d.ts` with `src/lib/graph/stage.ts` (no WebGL, no dependency);
  - the «Leggi come testo» toggle and the `(min-width: 47.5rem) and (min-height: 32em)` query of `src/scripts/colophon3d.ts`;
  - the fps harness `tests/visual/fps.spec.ts` (≥ 45 fps, Pixel 7 profile, CPU ×6).
- Data sources: the author's CV as reviewed in October 2026 (roles and dates in Appendix A); the author's statement of 2026-12-12 about 2000; the Claude Academy report of the author's organisation dated 2026-11-04 (11 courses, each with badge and certificate; Appendix A). Nothing else. Any fact outside these is missing data: ask, do not fill (CLAUDE.md rule 3).
- Author's instruction on the Anthropic courses (2026-12-12), verbatim: «aggiungi tutta la parte Learning su Anthopic con i corsi fatti nel file, anche se aziendali li ho pur sempre fatti io». Courses taken through the employer's Academy organisation are listed as the author's own, like any other course.

## Architecture decisions (ADR)

| # | Decision | Alternative rejected | Why |
|---|---|---|---|
| ADR-CHI-1 | One source of truth: a typed `timeline` collection in one data file. The CV sections (Esperienza, Formazione, Ricerca, Certificazioni e corsi, Progetti) are views of it, filtered by `kind`; no CV fact is written twice | A hand-written Markdown page next to a separate timeline | Two copies drift. The schema validates dates and fields at build time, as for `posts` |
| ADR-CHI-2 | Three layers: data (collection) → model (`src/lib/chi/timeline.ts`, pure functions, tested) → renderers. The 2D page and any future 3D view read only the model. A 3D form is a `TimelineShape`: a pure mapping from model entries to world points | Build a 3D view directly on the data | The form is still to be researched. Behind the seam, trying a form costs one mapping function and one sketch, not a rewrite of data or page |
| ADR-CHI-3 | The 2D timeline is canonical: semantic `<ol>` and `<time datetime>`, built at build time, no JavaScript. The 3D view, when it comes, is an enhancement over the same DOM, as in F4d | A 3D-only timeline | Readers without JS, screen readers, 320 px and 200% zoom keep the whole content (F4c-7, F4d-6, F4d-9) |
| ADR-CHI-4 | The 3D view uses the existing SVG engine: no WebGL, no new dependency. If the spike shows that the chosen form cannot be drawn with it, WebGL or a library goes back to the author as a separate decision, with sizes read from sources in the session | Adopt a WebGL library from the start | Every 3D scene on the site is zero-dependency SVG (F4d-11: 9.14 KB gzip of a 40 KB budget). An exception needs its own case |
| ADR-CHI-5 | Gate: `/chi/` is neither built nor linked until `CHI_APPROVED` is true (preview: `CHI_PREVIEW=1`, as DOC); only entries with `status: confermato` reach a production build | Publish, then correct | The personal text is the author's (F4-C). A wrong date on a CV is a defect, not a draft |
| ADR-CHI-6 | No email address, phone number or postal address on the page; contacts are links the author chooses | The CV's contact block | ARCHITETTURA §1: «niente email pubbliche». The site has no form and no tracker that would justify them |

## Author decisions
None yet. The session proposes, the author decides; answers are quoted verbatim and dated here.

## Open decisions (agent proposes, author decides)
Ask all of them in one batch before writing code.

| # | Question | Proposal |
|---|---|---|
| CHI-D1 | Name on the page | Heading «Gianluca Gagliano»; one line saying that the texts are signed «Jacob Vame». Footer and D-E unchanged |
| CHI-D2 | Route and title | `/chi/`, title «Chi sono» (ARCHITETTURA §3.1) |
| CHI-D3 | Where the page is linked | Footer, next to «Colophon» and «Come è fatto»; header unchanged (as DOC-8) |
| CHI-D4 | Contacts | GitHub profile link; LinkedIn only if the author wants it on the site; no email |
| CHI-D5 | CV detail | One entry per employer, with its roles inside (Key To Business, Neatec, IT PAS and Euroged have more than one) |
| CHI-D6 | Eras, section order, narrative | The eras of Appendix A, the section order under «Page», the draft of Appendix B. All three are drafts |
| CHI-D7 | Research | For each publication: title, year, venue, co-authors, DOI or public link. The period, place and context of the research work. The title of the third paper (the CV lists two) |
| CHI-D8 | The 2000 entry | «Tecnico IT nell'azienda di famiglia», without the company's name; the end year is needed |
| CHI-D9 | Certifications in preparation (Claude Certified Architect, CCAR-F and CCAR-P) | Left out until obtained; then added with date and verification link |
| CHI-D10 | Personal projects and community | Personal sites, public repositories and community activity appear only if public today, with the author's wording |
| CHI-D11 | Comment code of conduct (ARCHITETTURA §3.1) | Deferred to F3: there are no comments yet |
| CHI-D12 | Overlapping dates (Appendix A, «Overlaps to explain») | The author writes one short `overlapNote` for each overlap |
| CHI-D13 | Claude Academy courses completed after 2026-11-04 | The author re-exports the Academy report (CSV) and the new badges' PDFs; the session adds those courses with their dates and moves the programme's `end` |
| CHI-D14 | Public verification links of the Academy badges | Shown, one per course: they let a reader check the claim, which is the point of the page. The links are in the author's Academy report |
| CHI-D15 | Profile photo (author, 2026-12-12: «Prevedi anche uno spazio per la foto profilo che ti darò, non sono sicuro se 3D o meno») | A slot next to the opening, filled by the author's file (dimensions declared, `alt` written by the author, no third-party host). Flat (a framed photo) or 3D (the photo on a face of the site's isometric cube): the author chooses after seeing both in the examples (CHI3D-E) |

## Scope
In: the profile-photo slot (CHI-D15); the data file and its schema; the model library and its tests; the `/chi/` page (2D timeline and CV sections) behind the approval gate; the footer link chosen in CHI-D3; `check-dist` rules; visual references; the ROADMAP entry; the `TimelineShape` seam with one test-only shape.
Out (explicitly): any 3D on the live page (CHI3D); writing or rewording the personal text without the author's approval; changes to D-E, to the header or to other pages; comments and their code of conduct (F3); an English version; a downloadable PDF CV; structured data (JSON-LD); new dependencies; WebGL.

## Design

### Data
A `timeline` collection in `src/content.config.ts`, loaded with Astro's `file()` loader from one file under `src/data/chi/` (entries and eras). Check in the session which formats the installed Astro version's `file()` loader parses without a new dependency (rule 8); use JSON if YAML would need one.

Entry:

| Field | Type | Rule |
|---|---|---|
| `id` | slug | unique |
| `kind` | `lavoro` · `studio` · `ricerca` · `progetto` · `certificazione` · `corso` · `comunita` | |
| `title` | string (Italian) | |
| `org`, `place` | string, optional | |
| `start` | `YYYY` or `YYYY-MM` | the precision given is kept; never padded to a day |
| `end` | `YYYY`, `YYYY-MM` or `oggi`, optional | omitted = a point in time; never before `start` |
| `roles` | `{ title, start, end? }[]`, optional | each inside the entry's `[start, end]` |
| `items` | `{ title, area?, completed, link? }[]`, optional, for `corso` and `certificazione` | `completed` is `YYYY-MM-DD` and lies inside the entry's `[start, end]`; `link` only if the author wants it shown |
| `summary` | string ≤ 200, optional | |
| `links` | https URLs, optional | public pages only |
| `overlapNote` | string, optional | required when two `lavoro` entries of different `org` overlap by more than one month |
| `source` | `cv-2026-10` · `autore-2026-12-12` · `academy-2026-11-04` · `autore` (said by the author in an earlier session, to be confirmed) · `repo` · later sources as the author gives them | where the fact comes from |
| `status` | `confermato` · `da-verificare` | only `confermato` reaches production |

Era: `{ id, title, start, end }` (`end` may be `oggi`). Eras do not overlap. An entry, or each role of an entry, belongs to the era that contains its start: era membership is derived, never written by hand.

### Model: `src/lib/chi/timeline.ts`
Pure functions, no DOM, tested with `node --test`.
- `parseWhen(s)` → `{ year, month?, precision }`; `oggi` resolves to the build date.
- `buildModel(entries, eras)` → `TimelineModel`:
  - segments: one per role, or one per entry without roles;
  - each segment with `t0`, `t1` normalised to [0, 1] between the first start and the build date;
  - a `lane` per segment: greedy interval colouring, so concurrent segments get distinct lanes;
  - its `era`;
  - eras with their own `t0`, `t1`.
- `views(model)` → `esperienza` (`lavoro`), `formazione` (`studio`), `ricerca`, `certificazioni` (`certificazione` + `corso`, with their `items` grouped by `area`), `progetti`, newest first.
- An entry with `items` is one segment on the timeline (the whole programme), not one per item: eleven courses in four weeks would otherwise bury the years around them.
- `export interface TimelineShape { id: string; spine(t: number): P3; place(s: Segment): P3 }`, with `P3` imported from `src/scripts/engine3d.ts` (or moved to `src/lib/` if importing from a script is wrong for a library; say which in the findings). This phase implements only a test shape, `linear` (x = t, y = lane, z = 0).
- Nothing on the page depends on the build date except the word «oggi»: no computed «N anni». Otherwise visual references would drift by themselves.

### Page: `src/pages/chi/index.astro`
Section order, a draft for CHI-D6:
1. Apertura (author's text)
2. Il percorso (the timeline, by era)
3. Esperienza
4. Formazione
5. Ricerca e pubblicazioni
6. Competenze
7. Certificazioni e corsi
8. Lingue
9. Fuori dal lavoro
10. Contatti

How it is built:
- Timeline: one `<section>` per era, one `<ol>` of segments, each with `<time datetime>` for start and end. From 47.5rem, concurrent segments stand side by side by `lane`; below that they stack. An overlap note is visible text, not a tooltip.
- Visual language: existing tokens only. Era bands from `face1..3`, markers from `cube.*`, an isometric cube glyph as entry marker (static inline SVG, as the logo), the essays' typography. Any new colour pair goes into `scripts/check-contrast.mjs`.
- No client script. «Competenze», «Lingue» and «Fuori dal lavoro» are short author text (Appendix A and B), not timeline views.

### Gate: `src/lib/chi.ts`
`CHI_APPROVED = false`, same semantics as `DOC_APPROVED` (visible in `astro dev` and in builds with `CHI_PREVIEW=1`). New `check-dist` rules:
- unapproved: `/chi/` is not built and nothing links to it;
- approved: every page's footer links to it;
- no `da-verificare` entry in `dist/chi/`;
- no email address, phone number pattern or postal address on `/chi/`;
- no script and no third-party request added by the page.

## Acceptance criteria: CHI (each binary, each with a verification command or measurement)

| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| CHI-1 | `timeline` collection with the schema above; an invalid entry (bad date, `end` before `start`, role or item outside its entry) fails the build | `npx astro build` green; one negative fixture per rule fails | VERIFIED | 2026-12-17: build green on the real data; 4 negative edits of the real data fail the build (bad date, end before start, role outside, item outside), each with its message; rules unit-tested |
| CHI-2 | Every entry has `source` and `status`; a production build contains no `da-verificare` entry | `check-dist` rule; negative test with one `da-verificare` entry | VERIFIED | 2026-12-17: 20 entries, all with `source` and `confermato`; check-dist rule with negative test (`tests/chi-dist.test.ts`) |
| CHI-3 | Model tests: order, partial dates, `t` monotonic in [0, 1], distinct lanes for concurrent segments, each segment in exactly one era, two overlapping `lavoro` entries without `overlapNote` fail | `npm test` (new `tests/chi.test.ts`, added to the `test` script) | VERIFIED | 2026-12-17: `npm test` 95/95 (`tests/chi.test.ts`, CHI-3 tests and `parseWhen`) |
| CHI-4 | The CV sections are views: the items under «Esperienza», «Formazione», «Ricerca e pubblicazioni», «Certificazioni e corsi» are exactly the `confermato` entries of those kinds, newest first | test on `views()` and on the built HTML | VERIFIED | 2026-12-17: `views()` test and built-HTML test in `tests/visual/chi.spec.ts` (10/4/4 = confirmed entries, newest first) |
| CHI-5 | `TimelineShape` exists; the `linear` shape maps every segment to finite world points, in chronological order along the spine | `npm test` | VERIFIED | 2026-12-17: `npm test`, CHI-5 test |
| CHI-6 | With `CHI_APPROVED = false`, `/chi/` is not built and nothing links to it; with `CHI_PREVIEW=1` it is built | `check-dist`; negative test | VERIFIED | 2026-12-17: negative tests in `tests/chi-dist.test.ts`; production builds said «chi not published» until 80d71f2; now `CHI_APPROVED = true` after CHI-14 |
| CHI-7 | No new JavaScript on `/chi/`, no third-party request, no new dependency | `check-dist`; no change to `dependencies` in `package.json` | VERIFIED | 2026-12-17: check-dist OK with negative test; `package.json` changes only the `test` script |
| CHI-8 | Without JS, at 320 px and at 200% zoom the whole page reads; no overflow from 320 to 1600 px, 3 themes | Playwright `tests/visual/chi.spec.ts` | VERIFIED | 2026-12-17: `tests/visual/chi.spec.ts` CHI-8 tests (no JS at 320 px, 640 CSS px at 200%, 320–1600 px × 3 themes), local 7/7 and CI green on ddadb3d (https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/50110298005) |
| CHI-9 | axe without violations in the 3 themes; every date in `<time datetime>`; concurrent entries said in text; Lighthouse accessibility ≥ 95 | Playwright + axe; Lighthouse run recorded with version | VERIFIED | 2026-12-17: axe 0 violations × 3 themes, all dates in `<time datetime>`, «in parallelo con» in text; Lighthouse 12.8.2 accessibility 100 mobile and desktop |
| CHI-10 | Contrast ≥ 4.5:1 for text, ≥ 3:1 for era bands and markers, 3 themes | `node scripts/check-contrast.mjs` with the new pairs | VERIFIED | 2026-12-17: check-contrast OK; era marker faces were 1.34 and 2.01:1 in Ambra, now identified by a `--struct` outline (7.37 / 13.01 / 3.74:1) |
| CHI-11 | No email address, phone number or postal address on `/chi/` | `check-dist` patterns; negative test | VERIFIED | 2026-12-17: check-dist OK; negative tests in `tests/chi-dist.test.ts` |
| CHI-12 | The page names only organisations in the data and public projects with a link in `links`; no internal product, client or unpublished project is named | author's review in CHI-14, dated finding | VERIFIED | finding 2026-12-17 (third-party names removed by the author's decision; 0 matches in the built page) |
| CHI-13 | Visual references for `/chi/`, 3 themes × 390 and 1280 px, generated on the runner | `visual` workflow green | VERIFIED | 2026-12-17: references from the runner (d0941f1); `visual` green on ddadb3d, 254 passed (https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/50110298005) |
| CHI-14 | The author approves every text on the page and the `status` of every entry | dated finding quoting the author | VERIFIED | findings 2026-12-13 («le voci sono tutte confermate») and 2026-12-17 («tutti approvati») |
| CHI-15 | ROADMAP carries the CHI phase (Italian) with these criteria; ARCHITETTURA §3.1 gets a dated note that `/chi` now carries CV and timeline, without rewriting the original line | diff | VERIFIED | 2026-12-17: ROADMAP phase present; dated note under the `/chi` line of ARCHITETTURA §3.1, original line kept |
| CHI-16 | The Claude Academy programme is one segment on the timeline and, under «Certificazioni e corsi», one line per course grouped by area, with its completion date; the courses on the page are exactly those in the data, and their count matches the latest Academy report the author supplied | test on `views()` and on the built HTML; count compared with the report | VERIFIED | 2026-12-17: 17 courses in 4 areas, each with date and verification link; = 11 + 8 − 2 (findings 2026-12-13); `views()` test and `tests/visual/chi.spec.ts` |

## Phase CHI3D-S · Research spike: the 3D form
A separate session, after CHI is DONE. Objective: give the author enough evidence to choose the 3D form of the timeline, with sketches drawn from the real model.

Candidate forms (a minimum set; the spike may add others):

| Form | Mapping | Echo on the site | Main risk |
|---|---|---|---|
| A · Elica | time = angle and height along a helix (one turn = one era, or N years); lane = radius | «Un giro completo» (precession) | the far side hides labels |
| B · Stratigrafia | time = depth, oldest at the bottom; one stratum per era; segments as finds inside it | the archaeological research; the colophon's layers (F4d) | too close to the colophon, or the right family resemblance |
| C · Sentiero sulla tassellazione | time = a path across the home floor; segments as cubes on its quads; height = duration | home and Esplora; the most reuse of `engine3d` | crowded years crowd the path |
| D · Orbite | eras as orbits around «oggi»; segments as bodies on them | astronomy | time is not concentric: order gets harder to read |
| E · Linea d'universo | time vertical; horizontal = field of work, with a light cone of the possible | physics | the horizontal axis is an editorial classification: it must be the author's |
| F · Disco iperbolico | time from centre to rim of the Poincaré disk, recent years get more room | the hyperbolic-geometry project | mostly a 2D form; esoteric |

Honesty rule (from F4d Scope): a geometric property encodes only a real quantity of the data (date, duration, concurrency). Nothing else gets a size, a height or a colour intensity.

| # | Criterion | How to verify |
|---|---|---|
| CHI3D-S1 | `docs/proposte/CHI3D-forme.md` describes ≥ 4 forms, each with its `TimelineShape` mapping, what each geometric property encodes, pros, cons and risks | review |
| CHI3D-S2 | Each form has a static sketch drawn with `engine3d`/`stage` from the real model (`confermato` entries), 1280 px, 3 themes, under `docs/proposte/chi3d/`, with the script that regenerates them | files and script present |
| CHI3D-S3 | One comparison table, same measures for every form: overlapping labels in the sketch (count), keyboard selection possible, estimated JS gzip, fits 47.5rem × 32em, coherence with the site, honesty of encodings | table with measured numbers |
| CHI3D-S4 | A form that needs WebGL or a library says so, with sizes and APIs read from sources in the session | sources linked in the doc |
| CHI3D-S5 | The author chooses a form, quoted verbatim and dated; then `docs/spec/CHI3D-timeline-3d.md` is copied from `_TEMPLATE.md` and approved before any code | dated finding |

## Phase CHI3D · The 3D view (spec written after CHI3D-S5)
Criteria that do not depend on the form, fixed now:

| # | Criterion |
|---|---|
| CHI3D-I1 | From 47.5rem and 32em high, with JS, the 3D view exists. Default (as F4d D3) or opt-in is decided with the form. A control switches to the text timeline and back; the choice is remembered like Movimento |
| CHI3D-I2 | Below that threshold, without JS, at 200% and 320 px: the CHI page, text unchanged |
| CHI3D-I3 | Every segment can be chosen with mouse, Enter, Space and arrows; choosing shows the same content as its 2D entry; focus order = chronological order |
| CHI3D-I4 | Movimento off or reduced motion: no continuous animation, instant changes |
| CHI3D-I5 | JS of `/chi/` ≤ 40 KB gzip; no third-party request; no WebGL and no new dependency unless approved at CHI3D-S5 |
| CHI3D-I6 | ≥ 45 fps in `tests/visual/fps.spec.ts` |
| CHI3D-I7 | axe without violations in the 3 themes; Lighthouse accessibility ≥ 95; contrast ≥ 4.5:1 text, ≥ 3:1 graphics |
| CHI3D-I8 | Visual references of the 3D view, 3 themes × 1280 px, generated on the runner |
| CHI3D-I9 | The author approves the result in the 3 themes, dated finding |

## Order of work (CHI session)
1. Read `docs/ROADMAP.md` and this spec; add the CHI phase to the ROADMAP.
2. Ask CHI-D1…D14 in one batch; record the answers verbatim.
3. Data file from Appendix A (only entries without `????`), schema, negative fixtures.
4. Model and tests first (`tests/chi.test.ts`), then the page.
5. Gate and `check-dist` rules, with their negative tests.
6. Visual check in the 3 themes (rule 7), references on the runner, the six commands of rule 6.
7. Author's review (CHI-12, CHI-14); `CHI_APPROVED = true` only after it.
8. PR, merge to `main` (rule 10).

## Constraints
- Language: agent-facing files in English; human-facing text in Italian (the page, the data's human-facing fields, ROADMAP).
- Never invent content, dates, titles or venues: stop and ask the author. `status: da-verificare` is where a fact waits.
- Technical claims anchored to files/lines or sources.
- One phase per session: CHI, then CHI3D-S, then CHI3D.

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades. CHI3D-S and CHI3D have their own gates.

## Findings log (append-only, dated, never revisionist)
- 2026-12-12: spec opened from the author's request (Context). The seed data in Appendix A comes from the CV reviewed in October 2026 and from the author's statement of 2026-12-12. Open in the data: the research period and the publications' details, the end of the 2000 entry, two overlaps between employers, several dates of certifications and courses.
- 2026-12-12: on the author's instruction (Context), the Claude Academy programme was added from the organisation's report of 2026-11-04: 11 courses in three areas (Fondamenti 2, AI Fluency per ambito 6, Prodotto Claude 3), completed from 2026-10-21 to 2026-11-04. The author said on 2026-11-16 that more courses were completed after that report; they are open in CHI-D13.

- 2026-12-12: model, gate and examples built ahead of the author's answers (no page text written). `tests/chi.test.ts` (10 tests) and `tests/chi-dist.test.ts` (7 negative tests) pass; `npm test` 90/90 before the examples, 91/91 after. A production build has no `/chi/`; the same `dist` built with `CHI_PREVIEW=1` fails `check-dist` when checked as production with 2 failures (not approved; a `da-verificare` entry), and passes with `CHI_PREVIEW=1`.
- 2026-12-12: CHI3D-E examples at `/chi/esempi/` (preview only, never in production: `scripts/chi-dist.mjs`). Forms A Elica, B Stratigrafia, C Sentiero as `TimelineShape`s in `src/lib/chi/shapes.ts`, drawn by `engine3d` from the 15 seed segments; each with rotate/tilt sliders, selection by cube or by a chronological list of buttons (keyboard), and a live text line. Photo slot (CHI-D15) in two variants with a neutral placeholder: flat framed `<img>`, and the photo on a side face of the isometric cube (affine transform). Headless Chrome, 3 themes × 1280 and 390 px: no page error, no horizontal overflow. Observed: at 390 px the Elica's era labels and the selected label are clipped at the stage edges (label crowding, to be measured in CHI3D-S3); the first cut of the 3D photo was mirrored and was fixed before the screenshots were sent. Page JS max 17.44 KB gzip (site budget unchanged).
- 2026-12-12: the author's answers, verbatim: «D7 - non ho più i riferimenti, cercali tu / D8 - 2007 / D12 - ero consulente in HP, successori reda è successiva a Spindox / D13 - domani / Altre date generico: tra il 2003 ed il 2007. MCPS mentre lavoravo per Key2 / Foto allegata - testo Jacob Vame». Applied: `tecnico-it-famiglia` 2000–2007; `hp` with `overlapNote: "Ero consulente in HP."`; `corsi-visione` 2003–2007 (no institution given); photo in `src/assets/chi/foto.jpg` (JPEG 360×640, no EXIF), alt «Jacob Vame», shown in both variants of `/chi/esempi/`. All entries stay `da-verificare`.
- 2026-12-12: open after the answers. Successori Reda: the CV dates (2021-08 → 2022-01) put it inside Spindox (2019-09 → 2022-01), while the author says it came after Spindox; Euroged starts 2022-01, so the dates are needed before the entry goes in. MCPS: «while at Key To Business» (2011-06 → 2013-12) gives no year; a point on the timeline needs one (drawing the whole range would encode a duration that does not exist). The photo is 360 px wide: at 2× it is softer than the frame; a larger original would help.
- 2026-12-12: CHI-D7 search (web search, standard and extended, this session). Found: (1) «TECSIS: Low-cost methodology to distinguish archaeological findings», R. Ialuna, G. Gagliano, D. Gravili, D. Tegolo, Chemistry and Ecology 22 (sup1), 2006, DOI 10.1080/02757540600738500; the abstract places the work in a MIUR-funded project on technologies for archaeological parks in Southern Italy. (2) «Underwater archaeological mosaicing», F. Bellavia, G. Gagliano, D. Tegolo, C. Valenti, Proceedings ICCOMP'06 (10th WSEAS International Conference on Computers), pp. 1141–1146, 2006, iris.unipa.it handle 10447/40084. Not found: «Dealing with reconstruction problems: two case studies». The primary pages (www.tandfonline.com, iris.unipa.it) could not be fetched from the session (DNS refused by the sandbox): both entries are in the data as `da-verificare` with source `websearch-2026-12-12`; the author confirms them, or the hosts are allowed and the pages read. The research era's period is still unknown.
- 2026-12-12: second round of answers, verbatim: «3. Le pubblicazioni sono mie, confermale, luogo Palermo le date sono negli articoli / 25 Jan 2007 tecsis / 2006-01-01 underwater / 2006 l'ultimo / 1. Reda sta tra Spindox ed euroged, sono stati 6 mesi, sistema le date / 2. 2011,mi pare fosse settembre / 4. Metterei un modello 3D del mio volto / Per le altre scelte guidami». Applied: the three papers `confermato`, place Palermo, dates 2007-01 (TECSIS; the schema keeps months, not days), 2006-01 (mosaicing), 2006 («Dealing with reconstruction problems», venue still unknown). `ricerca-archeologia` and the era «Ricerca» span 2006 → 2007-01, derived from the papers' dates and therefore `da-verificare`. Spindox now ends 2021-07 so that Successori Reda keeps the CV's six months (2021-08 → 2022-01) between Spindox and Euroged; the alternative (moving Euroged's start) would contradict the CV's Euroged dates. MCPS 2011-09, `da-verificare` («mi pare»). CHI-D15: the author prefers a 3D model of the face; see the next finding.
- 2026-12-12: CHI-D15, 3D face. A single photo carries no depth: a 3D face built from it would be invented geometry, which the honesty rule and «never fabricate» exclude. A real model needs a capture (a phone 3D-scan app exporting glTF/OBJ, or photogrammetry from many photos). Proposed path, to be approved: the author's scan, decimated to a few hundred triangles and drawn flat-shaded by `engine3d` in the site's colours (no WebGL, no dependency), with the flat photo as the no-JS and small-screen fallback. Until a scan exists, the slot keeps the flat photo.
- 2026-12-12: third round, verbatim: «ok a tutte, GitHub è github.com/JacoVame, ma i modelli 3D li prevederei tutti. / NoEUcompression è pubblico / Si per la ricerca / Si per la foto profilo come hai detto, ma ti fornirò un modello 3D». Approved as proposed by the session in this conversation: D1 (heading «Gianluca Gagliano», one line on the signature «Jacob Vame»), D2 (`/chi/`, «Chi sono»), D3 (footer, next to Colophon and «Come è fatto»), D4 (GitHub only: https://github.com/JacoVame; no email, no LinkedIn), D5, D6 (era names and section order as drafted; the opening and era lines stay drafts until the author approves each word), D9, D10 (only public projects: this site and noEUcompression, public per the author), D11 (deferred to F3), D14 (one verification link per course, with the Academy report of CHI-D13). CHI-D7: the research period 2006 → 2007-01 is confirmed. CHI-D15: flat photo now; the author will supply a 3D model of the face, drawn later as proposed (decimated mesh, flat-shaded by `engine3d`, flat photo as fallback). CHI3D: the session recommended B · Stratigrafia as the starting form; the author wants all the forms available («li prevederei tutti»): CHI3D-S5 is therefore resolved as «all three, B as default», to be specified in `docs/spec/CHI3D-timeline-3d.md` before any code.
- 2026-12-12: `/chi/` built to the spec's «Page» order from the data and from `src/data/chi/testi.ts` (prose, every block `bozza`). Concurrency is said in text only between spans of work, study or research in the same era that share more than one month (a shared boundary month is not concurrency, Appendix A); points (papers, certifications) and courses are never «in parallel». Footer link when visible (CHI-D3). New `check-dist` rules with negative tests: every page links to `/chi/` from the footer once it is built; no `data-bozza` text in production. Headless Chrome, 3 themes, 320/390/1280/1600 px: no page error, no horizontal overflow; without JS the page reads (113 `<time>` elements); script tags identical to the layout's (3).

---

## Appendix A · Seed data (from the author; every entry starts as `da-verificare`)

`????` marks a missing fact. An entry with `????` stays out of the data file until the author gives the value.

```yaml
eras:  # draft names (CHI-D6); contiguous, non-overlapping
  - { id: radici,       title: "Radici",                 start: "2000",    end: "2003" }
  - { id: ricerca,      title: "Ricerca",                start: "????",    end: "????" }   # CHI-D7
  - { id: interfacce,   title: "Interfacce ricche",      start: "2008-05", end: "2013-12" }
  - { id: piattaforme,  title: "Piattaforme enterprise", start: "2014-01", end: "2019-08" }
  - { id: architettura, title: "Backend e architettura", start: "2019-09", end: "2025-05" }
  - { id: guida,        title: "Guidare e verificare",   start: "2025-06", end: "oggi" }

entries:
  - id: tecnico-it-famiglia
    kind: lavoro
    title: "Tecnico IT nell'azienda di famiglia"
    start: "2000"
    end: "????"                                    # CHI-D8
    summary: "Primo lavoro in ambienti informatici, come tecnico IT nell'azienda di mio padre."
    source: autore-2026-12-12

  - id: laurea-informatica
    kind: studio
    title: "Laurea in Informatica"
    org: "Università degli Studi di Palermo"
    place: "Palermo"
    start: "2000"
    end: "2003"
    source: cv-2026-10

  - id: ricerca-archeologia
    kind: ricerca
    title: "Ricostruzione 3D e mosaicatura subacquea per l'archeologia"
    start: "????"                                  # CHI-D7: period, place, context
    end: "????"
    source: cv-2026-10

  - id: pub-reconstruction
    kind: ricerca
    title: "Dealing with reconstruction problems: two case studies"
    summary: "Mosaicatura archeologica subacquea."
    start: "????"                                  # CHI-D7: year, venue, co-authors, DOI
    source: cv-2026-10

  - id: pub-tecsis
    kind: ricerca
    title: "TECSIS: Low-cost methodology to distinguish archaeological findings"
    start: "????"                                  # CHI-D7
    source: cv-2026-10

  - id: pub-terza
    kind: ricerca
    title: "????"                                  # CHI-D7: third paper
    start: "????"
    source: autore

  - id: italtel
    kind: lavoro
    org: "Italtel"
    place: "Torino"
    title: "Java Senior Developer, Flex Developer"
    start: "2008-05"
    end: "2010-09"
    summary: "Web service Java EE per la transcodifica di dati fra basi dati diverse; applicazioni RIA in Flex per proof of concept multimediali (TiLab)."
    source: cv-2026-10

  - id: firstel
    kind: lavoro
    org: "Firstel s.r.l."
    title: "RIA Developer"
    start: "2010-09"
    end: "2011-06"
    summary: "Applicazioni web per l'automazione di contatti telefonici (IVR) e per la reportistica statistica."
    source: cv-2026-10

  - id: key-to-business
    kind: lavoro
    org: "Key To Business"
    title: "Senior Developer"
    start: "2011-06"
    end: "2013-12"
    roles:
      - { title: "Senior Developer", start: "2011-06", end: "2013-12" }
      - { title: "CRM 2011 / SharePoint 2013 Extension & Customization Developer", start: "2013-07", end: "2013-12" }
    summary: ".NET con WPF e Silverlight, Windows Phone e Windows 8; poi servizi WCF e personalizzazioni per CRM 2011 e SharePoint 2013."
    source: cv-2026-10

  - id: hp
    kind: lavoro
    org: "HP"
    place: "Pomezia (RM)"
    title: "Senior Developer Consultant"
    start: "2012-07"
    end: "2013-06"
    overlapNote: "????"                            # CHI-D12: inside the Key To Business years
    source: cv-2026-10

  - id: neatec
    kind: lavoro
    org: "Neatec S.p.A."
    place: "Napoli"
    title: ".NET Solution Developer, poi .NET Senior Manager/Developer"
    start: "2014-01"
    end: "2016-12"
    roles:
      - { title: ".NET Solution Developer", start: "2014-01", end: "2016-12" }
      - { title: ".NET Senior Manager/Developer, Front End, SharePoint Senior Developer", start: "2015-08", end: "2016-12" }
    summary: "Servizi REST (OData v2, SOAP 1.2) su SharePoint per le app mobile di Enel Distribuzione; branding e sviluppo responsive su SharePoint 2013."
    source: cv-2026-10

  - id: it-pas
    kind: lavoro
    org: "IT PAS S.r.l."
    place: "Napoli – Roma"
    title: "SharePoint e .NET"
    start: "2016-12"
    end: "2019-07"
    roles:
      - { title: "Senior SharePoint Developer / Front End Senior Developer", start: "2016-12", end: "2017-09" }
      - { title: ".NET/SharePoint Analyst-Developer", start: "2017-09", end: "2019-07" }
    source: cv-2026-10

  - id: spindox
    kind: lavoro
    org: "Spindox"
    place: "Torino"
    title: "Senior .NET Developer"
    start: "2019-09"
    end: "2022-01"
    summary: "Soluzioni .NET su più tecnologie della piattaforma, dalle API a SharePoint."
    source: cv-2026-10

  - id: successori-reda
    kind: lavoro
    org: "Successori Reda"
    title: "Senior Backend Developer"
    start: "2021-08"
    end: "2022-01"
    overlapNote: "????"                            # CHI-D12: inside the Spindox years
    source: cv-2026-10

  - id: euroged
    kind: lavoro
    org: "Euroged"
    place: "Rivoli (TO)"
    title: ".NET Full Stack Developer, poi Technical Lead"
    start: "2022-01"
    end: "oggi"
    roles:
      - { title: ".NET Full Stack Developer", start: "2022-01", end: "2025-06" }
      - { title: "Technical Lead", start: "2025-06", end: "oggi" }
    summary: "Piattaforma documentale e PEC con valore legale: sviluppo full stack, poi architettura, sicurezza, guida del team e sviluppo assistito dall'AI con regole verificabili."
    source: cv-2026-10

  - id: mcps
    kind: certificazione
    title: "MCPS · Microsoft Certified Professional Solutions"
    start: "????"
    source: cv-2026-10

  - id: corsi-visione
    kind: corso
    title: "Artificial Intelligence & Pattern Recognition; Computer Vision; Programmazione visuale e 3D in OpenGL, DirectX e VRML"
    start: "????"                                  # dates and institution to be given
    source: autore                                 # listed on the author's public profile

  - id: claude-academy
    kind: corso
    org: "Anthropic · Claude Academy"
    title: "Percorso formativo su Claude Academy"
    start: "2026-10"                               # first enrolment 2026-10-09
    end: "2026-11"                                 # moves forward with CHI-D13
    summary: "Corsi Anthropic sull'AI Fluency e sui prodotti Claude, ognuno con badge e certificato verificabile."
    source: academy-2026-11-04
    items:                                         # titles as on the certificates; links: CHI-D14
      - { title: "AI Fluency: Framework and foundations", area: "Fondamenti",            completed: "2026-10-21" }
      - { title: "AI Fluency for builders",               area: "Fondamenti",            completed: "2026-10-21" }
      - { title: "AI Fluency for creative work",          area: "AI Fluency per ambito", completed: "2026-10-26" }
      - { title: "AI Fluency for educators",              area: "AI Fluency per ambito", completed: "2026-10-26" }
      - { title: "AI Fluency for nonprofits",             area: "AI Fluency per ambito", completed: "2026-10-26" }
      - { title: "Claude 101",                            area: "Prodotto Claude",       completed: "2026-10-27" }
      - { title: "Claude Code 101",                       area: "Prodotto Claude",       completed: "2026-11-03" }
      - { title: "Claude Platform 101",                   area: "Prodotto Claude",       completed: "2026-11-03" }
      - { title: "AI Fluency for pK-12 educators",        area: "AI Fluency per ambito", completed: "2026-11-04" }
      - { title: "AI Fluency for small businesses",       area: "AI Fluency per ambito", completed: "2026-11-04" }
      - { title: "AI Fluency for students",               area: "AI Fluency per ambito", completed: "2026-11-04" }
      # courses completed after 2026-11-04: from the re-exported Academy report (CHI-D13)

  - id: noeucompression
    kind: progetto
    title: "Compressione iperbolica del testo (prototipo di ricerca)"
    start: "2025"
    end: "2026-08"
    summary: "Parole nel disco di Poincaré. Lo studio del 2026 ha mostrato che il rapporto di compressione del prototipo premiava il degrado."
    links: ["https://github.com/JacoVame/noEUcompression"]
    source: repo

  - id: gagliano-dev
    kind: progetto
    title: "Run off at the mouth (questo sito)"
    start: "2026-11"
    end: "oggi"
    links: ["https://www.gagliano.dev"]
    source: repo
```

Overlaps to explain (CHI-D12): HP (2012-07 → 2013-06) falls inside Key To Business (2011-06 → 2013-12); Successori Reda (2021-08 → 2022-01) falls inside Spindox (2019-09 → 2022-01). Shared boundary months (Italtel → Firstel, Firstel → Key To Business, Neatec → IT PAS, Spindox → Euroged) need no note. Studying and working in 2000–2003 overlap by kind and need no note, but the opening text can say it.

Competenze, from the CV (the author trims; it is text, not timeline):
- Architettura e .NET: C#, .NET Framework e .NET moderno, ASP.NET Core Web API, ASP.NET WebForms (Telerik), Blazor, .NET MAUI, REST, design pattern, Entity Framework Core
- Dati: SQL Server e T-SQL, SQLite
- Cloud e infrastruttura: Azure (anche Key Vault), IIS, Windows Server, Docker a livello di progetto
- Automazione: PowerShell, più di dieci anni
- Linguaggi: Python, JavaScript e TypeScript, Java
- Sviluppo assistito dall'AI: governance, sviluppo guidato da specifiche, orchestrazione di agenti
- Lingue: italiano (madrelingua), inglese (professionale)

## Appendix B · Draft copy (BOZZA: the author approves or rewrites every word; nothing ships without CHI-14)

**Apertura**

> Ho cominciato nel 2000, da tecnico IT nell'azienda di mio padre, mentre studiavo Informatica a Palermo. Poi la ricerca [periodo: DA CONFERMARE]: ricostruzione 3D e mosaicatura di fondali per l'archeologia. Dal 2008 scrivo software per le aziende, fra Torino, Napoli e Roma: prima interfacce ricche in Java, Flex, WPF e Silverlight, poi piattaforme enterprise su SharePoint, poi backend e architetture .NET. Dal 2022 sono in Euroged, dove da giugno 2025 sono Technical Lead.
>
> Se c'è un filo, è una domanda: come faccio a sapere che funziona davvero? Su questo sito provo a farla anche a voi.

The second paragraph is the agent's reading of a common thread (the author's essays on falsifiability, the habit of measuring before claiming): a proposal, not a fact.

**Le ere, una riga ciascuna**
- Radici (2000–2003): tecnico IT nell'azienda di mio padre e laurea in Informatica a Palermo.
- Ricerca [DA CONFERMARE]: ricostruzione 3D e mosaicatura subacquea per l'archeologia.
- Interfacce ricche (2008–2013): Java EE e Flex in Italtel, poi RIA, WPF, Silverlight, Windows Phone, CRM.
- Piattaforme enterprise (2014–2019): SharePoint e servizi REST, fra Napoli e Roma.
- Backend e architettura (2019–2025): .NET dalle API a SharePoint, poi una piattaforma documentale e PEC con valore legale.
- Guidare e verificare (dal 2025): architettura, sicurezza e un team che sviluppa con l'AI secondo regole verificabili; i corsi Anthropic su Claude Academy.

**Fuori dal lavoro**
> Matematica, fisica e astronomia; varianti degli scacchi e game design.
- 2026-12-12: The author started the phase («prossima sezione del sito, leggi la spec e iniziamo la fase, dove ti mancano dati chiedi, per i modelli 3D crea degli esempi su cui valutare la resa e l'impatto UI/UX. Prevedi anche uno spazio per la foto profilo che ti darò, non sono sicuro se 3D o meno»). Two changes to this spec follow from it:
  - **CHI3D-E (examples, this session).** The author asked for 3D examples to judge rendering and UI/UX impact now, so part of the CHI3D-S spike is brought forward. The examples are drawn from the seed data of Appendix A, which is still `da-verificare`, so they are clearly marked as examples. They live behind the same gate as `/chi/` (preview only, never built in production) and serve only the author's choice. Choosing the form (CHI3D-S5) and the 3D view itself (CHI3D) stay as specified.
  - **CHI-D15 (photo slot)** added to the open decisions. The examples show the photo both flat and 3D, with a neutral placeholder until the author sends the file.
- 2026-12-13: The author reviewed the CHI3D-E examples on a private published copy and left two comments (verbatim):
  - On the page title: «titoli e sottotitoli sempre su una linea dove possibile; gli altri testi giustificati».
  - On form A: «linee troppo spigolose, intreccio tra i 2 path, sarebbe più bello avere delle superfici elicoidali ce crescono in ampiezza e altezza in base al tempo; le sovrapposizioni parallele in verità fanno parte della superficie non solo della linea, in questo modo si possono distribuire in modo da seguire la superficie; le etichette troppo invasive: non tutte insieme ma a comparsa quando il cursore seleziona o va in hover sulla zona/spazio a lei dedicato; la loro apparizione (delle etichette/labe) non deve sovrapporsi alla scena ma apparire "vicino" la struttura elicoidale - scegli se con una linea che li unisce - con la zona e la superficie evidenziate; rotazione/inclinazione + panning/tilt devono essere gestiti con mouse e touch, niente slider o pannelli.»
  - Done on the examples page only: titles nowrap where they fit, other text justified. Form A is now a helicoid ribbon (`elicoide()` in `src/lib/chi/shapes.ts`, tested). Angle and height are linear in time; radius and width grow with time; lanes run across the ribbon; a segment is its lane's patch over its duration. Labels appear one at a time on hover or selection, beside the form with a leader line, with the era zone and the patch highlighted. The rule is applied to B and C as well. Gestures replace the sliders: drag orbits, Shift or right drag pans, Ctrl+wheel or pinch zooms, two fingers pan. This is a new `primary: 'orbit'` option in `gestures3d.ts`; the default stays `pan` for the other scenes.
  - Deviation to confirm: «un giro = un'era» is dropped for a constant pitch (era gaps made flat, kinked stretches). Eras are now bands of the bare surface.
  - Open point for CHI3D: with no view pad, dragging has no single-pointer alternative. That conflicts with F4c-49 (WCAG 2.2 SC 2.5.7) if this form ships. Keys cover the keyboard, not pointer-only users.
- 2026-12-13 (round 2): The author's notes on the examples (verbatim): «A - Elica: 1. arricchisci le superfici con dettagli minimi ma presenti (non testo) in modo che appaiano più corpose; 2. prevedi una rotazione/zoom automatica per la gestione del rischio che mi hai indicato alla selezione; 3. rendi le superfici sempre morbide, anche non lineari, la vita nopn è così "ordinata". B - Stratigrafia: 1. il concetto e la resa sono buoni, ma non rende bene l'idea del tempo e i dettagli sono poco chiari; 2. gli strati nomi piacciono molto, sarebbero indicate delle mesh spesse quanto l'era come adesso, ma più morbide ed in linea con il sentiero rimanendo su più livelli. C - Sentiero: 1. la mesh più grande, i cubi meglio distribuiti; 2. trova una distruzione non lineare per rappresentare meglio i sentieri; 3. mancano le zone come per gli altri 2 scenari, vedile come gruppi di cubi lungo un sentiero».
  - A: the ribbon now has walls under its edges (body) and a groove at every January (detail). A deterministic swell bends radius, width, slant and height. It is decorative: a test proves height still rises strictly with time. Selecting an entry flies the camera: it turns the entry to the front and zooms in 1.3×; clearing returns to the whole form.
  - B: one soft layer per era (`strataMorbidi()`). Its relief top and bottom stay inside the era, so layers never cross (tested). A relief grid like the home floor, cores coloured by kind, and a time gauge with a tick per year and a longer one every five.
  - C: a winding trail (`sentieroCurvo()`, Catmull-Rom through fixed waypoints) over a 900-unit floor. Time = arc length (tested), concurrent entries side by side across the trail, bigger cubes. Era zones are tinted floor cells near each era's stretch.
  - The auto-fly on selection applies to B and C too, without rotation.
  - The author also sent six AI-generated views of their head for the 3D face. The two middle views carry the generating service's watermark. The agent declined to remove it and asked for clean originals or the service's own mesh export.
- 2026-12-13 (round 3): The author asked (verbatim): «correggi l'evidenza nel tema Ambra / per il volto/profilo aspetta il modello 3D / Nella B le mesh lasciale indefinite in larghezza e lunghezza in modo che non siano confinate in un parallelepipedo; togli il righello in altezza; usa un colore per evidenziare anche lo spessore al passaggio del mouse».
  - A: while an entry is lit, the other entries fade towards the background. In Ambra `--hi` and `--link` are both brown, so colour alone could not single it out.
  - B: the layers have no edges and fade out in three steps, like the home floor. The gauge is removed. When an era is lit, its underside grid and vertical struts show its thickness in the highlight colour.
  - The 3D face waits for the author's model.
- 2026-12-13 (round 4): The author asked (verbatim): «la pagina visualizza i modelli insieme, io vorrei un selettore/pannello che mi faccia scegliere tra le 3 forme; usa delle transizioni tra una vista e l'altra». The examples page now shows one form at a time:
  - A segmented tab list (arrow, Home and End keys) picks the form; the choice is kept in the URL hash. The default is B, the author's default choice.
  - The new form fades and rises in, and its camera flies in turning and closing in. With motion off or reduced motion it simply appears.
- 2026-12-13: **CHI-D15 decided** by the author (verbatim): «per ora scelgo solo la foto, il modello 3D ha un costo che non ha senso al momento sostenere». The profile photo is the flat image in the `/chi/` header (`src/assets/chi/foto.jpg`, alt «Jacob Vame»). The 3D face/avatar is out of scope for now; the cube-face variant stays only on the preview examples page. The author could not read `/chi/` (preview-only build), so a private published copy of the preview page was made for the review.
- 2026-12-13: **Entries confirmed** by the author (verbatim): «le voci sono tutte confermate». The 16 entries still `da-verificare` in `src/data/chi/voci.yaml` move to `confermato` (all 20 are now confirmed). This closes the entry half of CHI-14; the texts (Appendix B, all `bozza`) are still to be approved, so CHI-14 stays NOT-VERIFIED.
- 2026-12-13: **CHI-D13 answered.** The author supplied the Academy report (`Corsi_Anthropic_Claude_Academy.md` and `.csv`, links checked by the author on 2026-12-13, 11 courses up to 2026-11-04) and 19 badge PDFs. The 8 extra badges were read by the agent: course title and issue date from each badge, the verification code from its «Verify this badge at» link. Issued 2026-11-05: AI capabilities and limitations, Introduction to Claude Cowork, Introduction to Model Context Protocol. Issued 2026-11-11: Claude Code in action, Claude with Amazon Bedrock, Introduction to Claude Tag. Issued 2026-11-16: Building with the Claude API, Deploying Claude Enterprise with confidence.
  - Author's choice of areas (verbatim): «Proposta a più aree su solo questi corsi (gli altri non li voglio esporre) «AI capabilities and limitations» va in Fondamenti. API, MCP, Claude Code in action vanno in una nuova area «Sviluppo con Claude». Cowork e Tag vanno in Prodotto Claude». Read as: Claude with Amazon Bedrock and Deploying Claude Enterprise with confidence are not shown; the 11 courses of the report stay.
  - Done: `claude-academy` now lists 17 courses in four areas (Fondamenti 3, AI Fluency per ambito 6, Prodotto Claude 5, Sviluppo con Claude 3), each with its public verification link (CHI-D14). `end` stays `2026-11` (last course 2026-11-16). Source `academy-2026-12-13` (report plus badges). The PDFs are not committed: the links are the evidence.
  - CHI-16 count: 17 = 11 (report) + 8 (badges) − 2 (left out by the author).
- 2026-12-16: The author confirmed the Academy reading of 2026-12-13 («Si, va bene») and added the years before 2000. Facts given by the author (verbatim excerpts; the rest of the message is personal and is not recorded here at the author's choice): «Diploma tecnico A.Volta 1995 / Università di Palermo, ingegneria 95-96 / 96-99 per geologia / Non sono conclusi»; programming started at 12 «in gwbasic su un vic20», corrected after the agent's question to «sono sicuro del vic20, il gw basic invece con i primi ericsson 8088»; music, mathematics, physics and astronomy as passions; stars observed since age 10 with the author's father, mentor and astronomy popularizer, a developer «iniziato sulle schede perforate» and «arrivato … sino ad Asp.net webforms». Closing sentence, verbatim: «La scuola tecnica ed il pensiero scientifico mi hanno permesso di arrivare dove sono oggi, con 4 carte su cui costruire ed una strada solida su cui camminare.» The father's passing stays off the page for now; the author will write a separate section.
  - Accepted agent proposals: the father as mentor, astronomy popularizer and old-guard developer on the page; a new era «Radici» 1995–1999, the 2000–2003 era renamed «Informatica a Palermo» (id `informatica`); the closing sentence as the last paragraph of the opening; «a 12 anni» in prose only, not on the timeline.
  - Done: entries `diploma-tecnico` (1995), `ingegneria-elettronica` (1995–1996) and `scienze-geologiche` (1996–1999), `kind: studio`, titles marked «(non conclusa)», source `autore-2026-12-16`, `confermato`. Texts: opening rewritten around those facts, «Radici» and «Informatica a Palermo» era lines, «Musica» added to «Fuori dal lavoro»; every block stays `bozza`.
- 2026-12-16: The author asked (verbatim): «spezza il secondo paragrafo dopo il 2000». The opening's second paragraph now ends with the year 2000; «Fra il 2006 …» starts a paragraph of its own. Text unchanged, still `bozza`.
- 2026-12-17: The author asked (verbatim): «il paragrafo del filo è bello, ma è troppo sintetico e poco poetico, miglioralo» and «La foto: elimina lo sfondo nero, l'immagine deve adagiarsi sullo sfondo senza contrasti, il nero è troppo e sui temi scuri si perderebbe, fallo trasparente». The author also asked why the era is called «Interfacce ricche»; the agent explained it in the conversation and the name is unchanged pending the author's choice.
  - The «filo» paragraph is rewritten from facts already on the page (the stars with the author's father, the VIC-20, the question), still `bozza`.
  - Photo: background removed locally with `rembg` 2.x, model `birefnet-portrait` (compared with `u2net_human_seg` and `isnet-general-use` on the three theme backgrounds; it left no dark fringe on the beard or the hat brim). Saved as `src/assets/chi/foto.webp` (360×640, alpha, 42 KB); `foto.jpg` removed. The frame (border, radius, padding) is gone on `/chi/` and on the examples page, so the cut-out rests on the page background.
- 2026-12-17: The author chose the era name (verbatim): «usa «Gli anni di Flex e Silverlight»». Era `interfacce` (2008-05 – 2013-12) renamed; the id is unchanged. The opening's prose still says «interfacce ricche», pending the author.
- 2026-12-17: The author approved (verbatim): «sì, cambiala». The opening's third paragraph now reads «prima applicazioni in Java, Flex, WPF e Silverlight» instead of «prima interfacce ricche in …». Still `bozza`.
- 2026-12-17: The author approved the «filo» paragraph (verbatim): «il paragrafo del filo va bene». The other blocks of `testi.ts` are listed to the author for review; `APERTURA` stays `bozza` as a block until all its paragraphs are approved.
- 2026-12-17: **Texts approved** by the author (verbatim): «tutti approvati», in answer to the agent's numbered list of every text on the page (opening paragraphs, signature line, era names and era lines, skills, languages, «Fuori dal lavoro», the entries' summary lines, section headings). Every block in `src/data/chi/testi.ts` moves to `approvato`. With the entries confirmed on 2026-12-13, CHI-14 is VERIFIED.
  - Open against CHI-12 («no internal product, client or unpublished project is named»): two entry summaries, taken from the CV, name third parties: «Enel Distribuzione» (`summary` of the SharePoint/REST entry) and «TiLab» (`summary` of the Italtel entry). The author's approval covers the text, but the criterion forbids naming a client; the agent asked the author to choose (keep and amend CHI-12, or remove the names). CHI-12 stays NOT-VERIFIED until then.
- 2026-12-17: CHI-12 resolved by the author (verbatim): «Toglierle. Diventano per esempio «… per le app mobile di un grande distributore di energia» e «… proof of concept multimediali».». The Neatec summary now says «per le app mobile di un grande distributore di energia», the Italtel summary ends «proof of concept multimediali.». The other organisations on the page are the entries' own `org` (employers, schools, Anthropic), as CHI-12 allows. CHI-12 is VERIFIED.
- 2026-12-17: Technical checks, on the author's request (verbatim): «procedi con i controlli tecnici e chiudi i criteri». `CHI_APPROVED = true` (CHI-14 done). New `tests/visual/chi.spec.ts` (CHI-4, 8, 9, 16) and `/chi/` in `visual.spec.ts` (CHI-13, references from the runner via `[visual-refs]`). Finding: the era marker (the site's cube glyph) had two faces under 3:1 in Ambra (1.34 and 2.01:1); a 1.1-unit `--struct` outline now identifies it in every theme (WCAG 1.4.11), faces unchanged; checked by eye in the 3 themes. Lighthouse 12.8.2 (scratchpad install, not a dependency), accessibility 100 mobile and desktop. Local `npm run test:visual`: 230 passed, 23 failed, all screenshot comparisons (local font rendering, known; the new footer link to /chi/), 0 other failures.
- 2026-12-17: CHI-13 references. The `[visual-refs]` run on 9ca1c09 generated them (253 passed) but its push was rejected: the agent had pushed c0e1b58 meanwhile. The workflow was then dispatched on the branch (run 50108826132, success) and committed d0941f1: 6 new references `chi-{neon-viola,neon-corallo,ambra}-{390,1280}.png` and 44 others regenerated (small byte changes: every page now links /chi/ from the footer). The `visual` job on 9ca1c09 and c0e1b58 failed only on the 6 missing /chi/ snapshots (247 and 248 passed). The 390 px references were checked by eye in the 3 themes.
- 2026-12-17: CI on ddadb3d: `test` green, `visual` green (254 passed, 2 skipped; the 7 `chi.spec.ts` tests and the 6 `/chi/` references pass on the runner). CHI-13 VERIFIED. All 16 CHI criteria are now VERIFIED; merge to `main` (which publishes /chi/) waits for the author.
- 2026-12-17: Copilot review on PR #45 (bot, 5 comments). (1) `CHI_APPROVED = true` "should stay disabled": rests on the PR description written before CHI-14; the author approved every text and entry (findings above), so it stays; PR description updated. (2) `items` accepted for every kind: `entryProblems` now allows them only on `corso`/`certificazione` (`ITEM_KINDS`). (3, 4) `DAY` accepted impossible dates: new `isDay` checks a real calendar day (leap years included), used by `entryProblems` and therefore by the schema. (5) A role or segment without `end` rendered «– oggi»: it now renders the start alone (consistent with `entryProblems`, which treats a missing role end as a single month); same fix in the examples page; the unused `end()` helper removed. No rendered change on the real data (every role has an `end`). Evidence: `npm test` 96/96 (new test on items/kind and calendar days); negative builds on the real data exit 1 with «is not a calendar day» (2026-11-31) and «items are allowed only for corso, certificazione, not lavoro»; check-contrast OK; production and `CHI_PREVIEW` builds + check-dist OK; `chi.spec.ts` 7/7.
- 2026-12-18: The author proposed a change before publishing (verbatim): «Stamattina pensavo che i tab per la visualizzazione dei 3 scenari 3D, fossero un più. L'idea era di aggiungere delle frecce per l'avanzamento degli scenari a discrezione del visitatore. Inoltre aggiungerei il perché dei 3 scenari dissimili tra loro: "per me la vita è costellata di eventi più o meno importanti, più o meno durevoli, e non è possibile osservarli e misurarli per tutti allo stesso modo. Queste sono 3, le mie 3 sezioni di una vita viste con 3 lenti diverse."». After the agent's critique (the three forms show the same whole timeline, not three sections; no form encodes importance), the author decided (verbatim): «Io pubblicherei tutto insieme, solo dopo queste modifiche, con un'altra PR. Scelgo la A per coerenza, la C conservala per una scelta futura. Sul ragionamento dei Tab hai ragione, ma a me non piacciono molto, sanno di software gestionale. Anche le frecce sole sono poco pratiche. Quelche idea stravagante che non disturbi le scene 3D? Sul 3 in cifre ti do nuovamente ragione, ma a volte per me è più pratico, lascio a te queste correzioni che sei molto più preciso.»
  - Consequences: PR #45 is not merged; `/chi/` and the 3D view ship together in a new PR, after the CHI3D changes. All three forms are kept as «three lenses» (this replaces CHI3D-S5's «the author chooses a form»; the CHI3D spec must say so). The form selector must be neither a tab bar nor bare arrows, and must stay outside the 3D stage (proposals pending).
  - Approved lens text, variant A: «La vita è costellata di eventi: alcuni durano anni, altri pochi mesi; alcuni corrono in parallelo, altri si chiudono prima che ne cominci un altro. Come in cielo, non tutto si osserva con lo stesso strumento. Per questo qui la stessa storia passa sotto tre lenti diverse.»
  - Kept for a future choice, variant C (valid only if each lens shows a different section of the timeline): «La vita è costellata di eventi più o meno lunghi, e non tutti si lasciano misurare allo stesso modo. Qui ne guardo tre sezioni, ognuna con la lente che le si addice.»
  - Numerals in prose, delegated by the author: «a 12 anni» → «a dodici anni», «a 10 anni» → «a dieci anni», «con 4 carte» → «con quattro carte» (`src/data/chi/testi.ts`). Technical numerals (3D, Windows 8, vol. 22, 10ª, years) stay as they are.
- 2026-12-18: The author chose the selector (verbatim): «Scelgo la 1 con la 3, dammi tu i nomi più adatti se trovi una correlazione con quello che moatrano. Le righe descrittive le scriverei partendo dai nomi. Per ogni lente però vorrei una transizione con una sfocatura diversa dalle altre. Non sprechiamo token con gli esempi, il contesto è chiaro, puoi procedere. Appena ho i nomi penso alla frase.» Done on the examples page (`/chi/esempi/`, preview only), branch `claude/chi3d-lenti-*`:
  - The tab list is replaced by a telescope filter wheel beside the stage (never over it): three lens buttons on a disc, a fixed notch marks the optical path, the chosen lens turns to it by the shortest way. Underneath it is a radio group (arrows, Home/End, roving tabindex), with «Lente n di 3», the name and one line in a polite live region.
  - Proposed names (agent, pending the author): A Elica → «Orbite» (one turn per era), B Stratigrafia → «Strati» (depth = time, a layer per era), C Sentiero → «Cammino» (distance along the way = time). Each also echoes the page: astronomy with the father, the years of geology, «una strada solida su cui camminare». Internal ids (`elica`, `strati`, `sentiero`) and the URL hash are unchanged.
  - Draft lines (agent, pending the author, built only on what each form encodes): Orbite «Ogni era è un giro completo: il tempo sale lungo la spirale, e ciò che è accaduto in parallelo si allarga di lato.»; Strati «Si scava nel tempo: ogni era è uno strato spesso quanto è durata, la più antica sul fondo, oggi in superficie.»; Cammino «Il tempo è la strada percorsa: ogni voce è una pietra miliare posata dove comincia, alta quanto è durata.»
  - One defocus per lens, 650 ms, an SVG Gaussian on the entering figure: Orbite isotropic with a small spin, Strati vertical with a settling move from above, Cammino horizontal with a sideways step. Motion off or reduced motion: no blur, no animation, no wheel turn.
  - Evidence: preview build OK; screenshots in the 3 themes at 1280 and 320 px, no horizontal overflow (0 px in all 6), mid-transition frames show the three different blurs; axe on the selector 0 violations in the 3 themes; keyboard Right twice goes Strati → Cammino → Orbite with the wheel at −360° (shortest way); with reduced motion the figure has no filter and no animation.
  - Still pending before production: the author's names, lines and lens sentence (variant A); the CHI3D spec (`docs/spec/CHI3D-timeline-3d.md`, CHI3D-S5 now «all three forms as lenses») approved before the 3D view goes into `/chi/`.
- 2026-12-18: The author (verbatim): «i nomi vanno bene, correggi anche «ed il» e «ed una»». Lens names Orbite, Strati, Cammino approved; the three descriptive lines and the lens sentence are still pending. The closing sentence now reads «La scuola tecnica e il pensiero scientifico … con quattro carte su cui costruire e una strada solida su cui camminare.» (`src/data/chi/testi.ts`). The «ed il» in a verbatim quote inside a `voci.yaml` comment is left as quoted.
- 2026-12-18: The author (verbatim): «vanno bene le tre frasi, cambia pietra miliare in pietra». The lens texts are approved and moved to `src/data/chi/testi.ts` (`LENTI_INTRO`, variant A; `LENTI`, per lens name, sentence and line; Cammino's line now says «una pietra»). The examples page reads them from there: intro above the wheel, then «Lente n di 3», name, sentence (italic) and line. Evidence: preview build OK; 3 themes × 1280/320 px without overflow; axe on the selector 0 violations. `docs/spec/CHI3D-timeline-3d.md` drafted for the author's approval (CHI3D-S5).
