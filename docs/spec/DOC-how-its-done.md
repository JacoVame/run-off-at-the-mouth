# Phase spec: DOC · Come è fatto (technical documentation)

Status: NOT STARTED (spec APPROVED by the author on 2026-12-08: decisions and criteria)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-08

Phase ID "DOC" is provisional: naming is the author's call.

## Objective (one sentence)

A consultable "how it's done" for the site: how it works and why, from a map of its parts to the article publication
flow, organised by questions (e.g. "how does a page come to be", "how does an article get online"), not by folders.

## What is already established

- Author request, 2026-12-08: «Prima di F3 dobbiamo fare un altra fase per la documentazione.»
- It must not replicate the colophon (`src/pages/[colophon].astro`: *what* the site is made with) and must not be
  another README (`README.md`: *how to run it*).
- Existing documents it touches, to be read before writing and kept consistent with:
  - `docs/ARCHITETTURA.md` (v0.3, 2026-11-29): the design document written before the build. It already covers
    hosting, CI/CD (§6.5) and scheduled publication (§6.6), and also describes plans not built (F3 back-end,
    VPS, SQLite). Its relation to the new document is open (DOC-D9).
  - `docs/F0-guida.md`: step-by-step setup of repository, Pages and DNS.
  - `docs/GSD.md`: the execution loop.
  - `docs/ROADMAP.md` and `docs/spec/*.md`: phases, author decisions, criteria, findings.
- Every statement in the future document must trace to a file, a spec, a finding or a CI run (CLAUDE.md rule 3).

## Decisions (author)

| # | Decision | Options | Agent recommendation | Author's choice (date, words) |
|---|---|---|---|---|
| DOC-D1 | Audience | (a) the author in six months plus agent sessions; (b) also a curious reader; (c) other | (a) | 2026-12-08: (b), «Anche il lettore curioso» |
| DOC-D2 | Location | (a) `docs/` in the repository (internal); (b) a page or section of the site (public: Italian, site themes, F4c a11y/visual tests apply); (c) both, one source and two renderings | (b), given D1 (b) | 2026-12-08: (b), «Sezione del sito» |
| DOC-D3 | Language | (a) Italian; (b) Italian with English code identifiers kept as-is | (b) | 2026-12-08: (b), «Italiano + identificatori» |
| DOC-D4 | Shape | (a) one long page with an index; (b) several short pages, one per question; (c) other | (b), with an index page | 2026-12-08: (b) with an index page, «Indice + una pagina per domanda» |
| DOC-D5 | Scope | confirm or edit the proposed outline below | all 7 | 2026-12-08: all 7 pages as proposed, «Tutti e 7». The session roles and the LinkedIn rule become public. **Revised 2026-12-08** after a risk review asked by the author («Esaminiamo bene D5: i ruoli e le sessioni…»; answer «sì, rivedi D5 così»): pages 3 and 6 as in the revised outline below |
| DOC-D6 | Diagrams | (a) none; (b) a few hand-made SVG diagrams (build pipeline, publication flow); (c) Mermaid, only if D2 allows rendering it without a third-party request | (b) | 2026-12-08: (b), «Pochi SVG fatti a mano» (2–3: build pipeline, publication flow), theme colours and a text alternative |
| DOC-D7 | Staying current | (a) every claim links to file:line, spec or finding, and a check in `check-dist` or a unit test fails on broken links; (b) links only, no automated check; (c) other | (a), file plus symbol rather than file:line | 2026-12-08: (a) as file plus symbol, «File + simbolo, con controllo»: each claim cites a file and a named symbol (or a spec, finding or CI run); `check-dist` fails if the file or the symbol is gone |
| DOC-D8 | Roadmap placement | (a) a new phase before F3; (b) after F3; (c) an activity outside the phases | | 2026-12-08: (a), from the author's request «Prima di F3 dobbiamo fare un altra fase per la documentazione.» |
| DOC-D9 | Relation to `docs/ARCHITETTURA.md` | (a) stays as the historical design document, with a note at the top pointing to the site section for what is built; (b) absorbed and retired (built parts to the section, F3 plans to the F3 spec); (c) no link | (a) | 2026-12-08: (a), «Resta come progetto storico» |
| DOC-D10 | Entry point (the header has no room left, F4c-22) | (a) footer link next to «Colophon» plus a link from the colophon; (b) colophon only; (c) header item | (a) | 2026-12-08: (a), «Footer + colophon» |

### Outline as first proposed (DOC-D5; items 3 and 6 superseded on 2026-12-08, see the revised outline)

1. Map of the parts: Astro 7 static on GitHub Pages; pages (home, article, /leggi/, /esplora/, colophon, 404); key
   components (header with «Opzioni» below 60rem, AudioControl); `src/lib`; styles and the 3 themes.
2. From Markdown to page: KaTeX and Shiki at build time, Esplora graph, OG images, search index, feed.
3. Article publication flow: session roles (article vs engineering), branch → PR → CI → merge on the author's
   request → deploy; the scheduled publication is suspended; nothing on LinkedIn unless the author decides.
4. Safety nets: `npm test`, `check-contrast`, `check-dist` (its rules), Playwright on the built site and the
   fixture, visual references regenerated on the runner with `[visual-refs]`, axe; Lighthouse as a local measurement.
5. Audio: manifest, `public/audio`, per-track volume to −16 LUFS, nothing downloaded before the press, resume,
   credits and licence basis.
6. Method: ROADMAP phases, specs before code, binary criteria with evidence, append-only findings, GSD.
7. Decisions and why: author decisions with date and spec link (e.g. YouTube rejected; breakpoint
   47.5 → 53 → 60rem).

### Revised outline (DOC-D5, author decision 2026-12-08): items 3 and 6 replace those above

3. How an article gets online: (a) a statement on how AI is used in writing the articles, **written by the author
   in their own words**; the agent adds only the source links and never drafts, paraphrases or completes it;
   (b) the publication flow in one sentence plus the diagram: nothing goes online without automated checks and the
   author's yes. Out: the LinkedIn rule, session and branch names, GSD as a tool.
6. Method: the rules described as facts (phases, specs before code, binary criteria with evidence, append-only
   findings), with links to findings, including those that record errors (e.g. the header wrapping on the CI
   runner; the deploy started by hand). No adjectives about the author or the project.

## Scope
In: a public site section in Italian (code identifiers kept as-is): one index page and seven short pages, one per
question of the outline above; 2–3 hand-made inline SVG diagrams; a footer link and a link from the colophon; a
`check-dist` rule for sources and visibility; tests (axe, visual references, overflow); a note at the top of
`docs/ARCHITETTURA.md`; the phase in `docs/ROADMAP.md` before F3.
Out (explicitly): replicating the colophon's list of tools and versions; README-style run instructions; any
publication outside the repository and the site; writing the documentation before this spec is approved.

## Acceptance criteria (each binary, each with a verification command or measurement)

Approved by the author on 2026-12-08 («Approvati»), URL `/come-e-fatto/` included. Per-page slugs are proposed with the copy and approved under DOC-13.

| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| DOC-1 | The section has an index page `/come-e-fatto/` and exactly 7 pages, one per outline item (DOC-D5), each titled as a question; the index links all 7 in order | `check-dist`: 8 pages built, index links = the 7 pages in order | NOT-VERIFIED | |
| DOC-2 | Nothing is published automatically: until the author approves the copy (a `DOC_APPROVED` flag, same pattern as `COLOPHON_APPROVED` in `src/lib/colophon.ts`), the pages and their links are absent from the production build and visible only in `astro dev` or with a preview variable | `check-dist`: no page and no link while the flag is false; Playwright on a preview build | NOT-VERIFIED | |
| DOC-3 | Every paragraph and list item of the body cites at least one source: a repository file plus a named symbol, a spec, a finding or a CI run (DOC-D7) | `check-dist`: each body `p`/`li` contains a source link | NOT-VERIFIED | |
| DOC-4 | Every file-plus-symbol source resolves: the file exists in the repository and the symbol appears in it | `check-dist`: fails on a missing file or symbol; a unit test proves it fails on a broken fixture | NOT-VERIFIED | |
| DOC-5 | It does not replicate the colophon: no tool version from the colophon's list appears on these pages; they link to the colophon instead | `check-dist`: none of the colophon's version strings on the 8 pages; one link to `/colophon/` | NOT-VERIFIED | |
| DOC-6 | Italian copy, `lang="it"`; code identifiers, paths and commands in `<code>` and unchanged | `check-dist`: `lang="it"`; every source symbol is shown in `<code>` | NOT-VERIFIED | |
| DOC-7 | 2 or 3 inline SVG diagrams (build pipeline, publication flow), each with `role="img"` and a text alternative, coloured only by theme variables; text in them ≥ 4.5:1 and lines ≥ 3:1 in the 3 themes | `check-dist`: count, `role`, `title`/`desc`, no hard-coded colour; Playwright: computed contrast in 3 themes | NOT-VERIFIED | |
| DOC-8 | Entry points (DOC-D10): a footer link next to «Colophon» and a link from the colophon; the header is unchanged | Playwright on the built site; F4c-22 still green | NOT-VERIFIED | |
| DOC-9 | Accessibility and layout: axe without violations on the 8 pages in the 3 themes; no horizontal overflow from 320 to 1600 px every 80 px; Lighthouse accessibility ≥ 95 on the index and one page, mobile and desktop (local measurement) | Playwright + axe; Lighthouse 12.8.2 | NOT-VERIFIED | |
| DOC-10 | Visual references for the index and one page, 3 themes × 390 and 1280 px, generated on the runner | `npm run test:visual` on CI | NOT-VERIFIED | |
| DOC-11 | No new JavaScript and no third-party request: the pages load only what every page already loads, within the F4c budgets | `check-dist` budget line; no external `src` | NOT-VERIFIED | |
| DOC-12 | `docs/ARCHITETTURA.md` opens with a dated note: historical design document, the built site is described at `/come-e-fatto/` (DOC-D9) | `grep` on the first lines | NOT-VERIFIED | |
| DOC-13 | The author has reviewed and approved the copy of every page; approval recorded as a dated finding with the author's words | finding in this spec | NOT-VERIFIED | |
| DOC-14 | Page 3 carries the author's AI-use statement verbatim, as the author supplied it; whether AI-transparency rules (e.g. the EU AI Act) apply to the articles is checked against sources read in a session and the outcome is recorded as a finding before the pages are made visible; no page contains «LinkedIn», a session or branch name, or «GSD» | `check-dist`: the statement equals the approved text; forbidden terms absent; finding with sources | NOT-VERIFIED | |

## Constraints
- Language: agent-facing files in English; human-facing text in Italian.
- Never invent content, relations or data: stop and ask the author.
- Technical claims anchored to files/lines or sources.
- Editorial, structural and scope decisions are the author's: the agent proposes, never decides.
- No merge without the author's explicit request; no publication anywhere.

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-08: Spec opened from the author's request. `docs/ARCHITETTURA.md` already covers part of the ground
  (hosting, CI/CD, scheduled publication) and mixes built and unbuilt parts; added DOC-D9 so the author decides how
  the two documents relate. DOC-D8 recorded from the author's own words; not asked again.
- 2026-12-08: Decisions DOC-D1…D7, D9, D10 answered one at a time by the author (D10 added: the header has no room for another item). Criteria DOC-1…DOC-13 approved («Approvati»). The documentation may now be written; nothing is published until DOC_APPROVED is set by the author's decision and the merge is requested.
- 2026-12-08: DOC-D5 revised by the author after a risk review: the repository is already public (`docs/ARCHITETTURA.md` §0.1), so the section adds findability and the author's voice, not new disclosure. Page 3 keeps an AI-use statement written by the author (pending: the agent cannot infer how much of the writing is AI's) and the publication flow in one sentence; the LinkedIn rule, session and branch names and GSD are dropped. Page 6 describes rules as facts and links findings, including errors. DOC-14 added to make this binary; it comes from the approved revision, and the legal check on AI transparency has no source yet.
- 2026-12-08: Structure built, hidden from production (DOC-2): `src/lib/doc.ts` (`DOC_APPROVED = false`, `DOC_PAGES`, `DOC_FORBIDDEN`), the `howto` collection in `src/content/come-e-fatto/` (7 placeholders «In preparazione.»), `src/pages/come-e-fatto/[...index].astro` and `[slug].astro`, footer and colophon links, `src/lib/markdown/rehype-repo-sources.mjs`, `scripts/doc-sources.mjs`, `check-dist` rule 12, `tests/doc-sources.test.ts`, `tests/visual/doc.spec.ts` and `doc-fixture.spec.ts`. Production build: section absent, `check-dist` OK. Preview build (`DOC_PREVIEW=1`): 8 pages built, structure checks pass, and `check-dist` fails only on the 7 placeholders («p without a source»), as it must until the copy is written. Question titles and slugs are proposals, approved with the copy (DOC-13).
- 2026-12-08: The author supplied a formal AI-use declaration (file `Dichiarazione_formale_sulluso_dellIA.md`, not committed) and asked to verify it before use. Checked against the repository: (1) every commit that touched `src/content/posts/` is authored by the agent; the three essays and two articles were imported verbatim from author-supplied bundles (spec F1b, findings of 2026-12-01/02), which the declaration does not contradict, but a reader of the public history sees only agent commits; (2) no record in the repository of the «lettore esterno» review the declaration states for every text; (3) `docs/spec/F1b-essay-import.md` records Riemann claims «NOT verified» (2026-11-30) and no later record of their verification before the v2 publication of 2026-12-02; (4) the declaration's «Strumenti utilizzati» table and signature fields are blank templates; (5) the 70/30 split is a self-assessment with no measurable source, so DOC-3 cannot cite one: the statement must be exempt from DOC-3 as the author's own text (DOC-14). AI Act Article 50 could not be read: artificialintelligenceact.eu and eur-lex.europa.eu are not reachable from this environment. Nothing of the declaration is used until the author answers.
- 2026-12-08: Author: «sì, usa la versione breve» (the declaration's «Allegato — Versione breve» for page 3, without the blank template fields), and gave the AI Act source https://eur-lex.europa.eu/legal-content/IT/TXT/PDF/?uri=OJ:L_202401689. The author approved adding eur-lex.europa.eu and the AWS WAF token host it requires to the environment; the PDF could still not be retrieved (EUR-Lex answers 202 with an anti-bot challenge, and solving it with a headless browser was refused by the session's permission check). Article 50 remains unread. Points (1) external reader and (2) Riemann claims of the previous finding are still unanswered; the short version states both.

- 2026-12-08: AI Act check (DOC-14). Source: Regulation (EU) 2024/1689, Italian edition, OJ L of 12.7.2024, ELI http://data.europa.eu/eli/reg/2024/1689/oj; the full PDF text was supplied by the author in the session (retrieved by the author from the EUR-Lex URL above), page numbers are the PDF's. Verbatim: Art. 50(4), second subparagraph (p. 82): «I deployer di un sistema di IA che genera o manipola testo pubblicato allo scopo di informare il pubblico su questioni di interesse pubblico rendono noto che il testo è stato generato o manipolato artificialmente. Tale obbligo non si applica […] se il contenuto generato dall'IA è stato sottoposto a un processo di revisione umana o di controllo editoriale e una persona fisica o giuridica detiene la responsabilità editoriale della pubblicazione del contenuto.» Art. 50(5) (p. 83): the information is given «in maniera chiara e distinguibile al più tardi al momento della prima interazione o esposizione». Art. 2(10) (p. 46): «Il presente regolamento non si applica agli obblighi dei deployer che sono persone fisiche che utilizzano sistemi di IA nel corso di un'attività non professionale puramente personale.» Art. 3(4) (p. 46): "deployer" excludes use «nel corso di un'attività personale non professionale». Recital 134 (p. 34) repeats the human-review / editorial-control exception. Art. 113 (p. 123): the Regulation applies from 2 August 2026 (Chapters I and II from 2 February 2025). Whether Art. 2(10) or the Art. 50(4) exception applies to this site is the author's interpretation; the agent records the text only. The page-3 statement is the author's own and stays verbatim.
- 2026-12-08: Declaration point (1) answered by the author: an external reader reviews every published text. The reader's identity is withheld at the author's request and is not recorded anywhere in the repository.
- 2026-12-08: Declaration point (2), Riemann sources: the author does not remember verifying them against the originals and asked for verification now. Twelve of the cited hosts (all but arxiv.org) were added to the environment allowlist with the author's approval; the session's fetch tool still could not resolve them, and downloading them by other means was refused by the session's permission check. Claims of spec F1b line 35 (61 GB, Tao 2050 / FRI 10 %, Masullo 940 pages, 175,187 modules, Bridson quote, 17 M lines) remain NOT verified. Open until a session reads the originals.
- 2026-12-08: Riemann sources read with `curl` (author-authorised): claim-by-claim result in `docs/spec/F1b-essay-import.md`, finding of 2026-12-08; claims 1–4, 7, 9 and 14 verified, claims 5, 6, 8 and 10–13 have at least one part that differs or is in no cited source; essay unchanged pending the author's decision.
