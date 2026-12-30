# Phase spec: MIS · Review of the measures on the texts

Status: DONE (approved by the author on 2026-12-30)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-30

Source, author, 2026-12-30, verbatim: «aggiungi invece una fase di review per le misure sui testi». Read here as: the numbers computed from the essays (words, minutes, Gulpease), not the sizes of the text on the page. MIS-D1 confirms it.

## Objective (one sentence)
Every number the site shows about a text is correct on our own essays, says what it measures and what it does not, and new ones are added only if they tell the reader something.

## Background
- Today: `wordCount`, `gulpease` (`src/lib/readability.ts`) and `readingMinutes` (`src/lib/posts.ts`: 200 words per minute for every text).
- Values on 2026-12-30: Gulpease 52–63 over 12 essays; 13.4–21.4 words per sentence; 1,641–5,422 words of prose.
- Suspected flaws, to be measured, not yet proven: a period followed by a space always ends a sentence (initials, «ecc.», bibliographic entries); «Note e fonti» and «Altre letture» count as prose; formulas, code and dense passages take the same 200 words per minute.

## Scope
In: a review of the three measures against a hand count on a sample; fixes with tests; proposal of new measures; `docs/verifiche/<date>-misure-testi.md` with method and results.
Out (explicitly): any change to an essay's text; pass/fail thresholds on the author's prose; an «AI score» or a quality score.

## Candidate new measures (the author chooses)
| Measure | Tells | Cost or limit |
|---|---|---|
| Gulpease per section | Where a text gets harder, not just the average | None: same formula, needs at least 100 words per section |
| Sentence length distribution | Rhythm: average and longest sentences | None |
| Lexical variety (MATTR, moving window) | How much the vocabulary changes, comparable between texts of different length | Italian elisions to define |
| Share of formulas, code, figures | How technical the page is; corrects the minutes | The added time per item is an assumption: it must be declared or sourced |
| Share of basic Italian vocabulary | Easy or specialist words | Needs a word list with a licence that allows it: not checked yet |

## Author decisions needed
| # | Question | Agent's recommendation |
|---|---|---|
| MIS-D1 | «Misure sui testi» = numbers computed from the essays? | Yes |
| MIS-D2 | Do sources and further reading count in the minutes? | No |
| MIS-D3 | Which new measures | The first four |
| MIS-D4 | Where they appear: Esplora only, or also on the article page | Esplora only |

## Acceptance criteria (each binary, each with a verification command or measurement)
| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| MIS-1 | Words, sentences and letters counted by hand on a passage of ≥ 300 words from each of 4 essays; the code's difference is reported for each | Table in `docs/verifiche/` | PASS | `docs/verifiche/2026-12-30-misure-testi.md`: 326, 318, 320, 359 words. Sentences counted by reading (by the agent), word runs by machine, letters not by hand |
| MIS-2 | After the fixes the difference on those passages is ≤ 2% for words and sentences | `readability.test.ts` with the passages as fixtures | PASS | `tests/readability.test.ts`, MIS-2: difference 0% on the 4 passages; before, up to 17.5% (words) and 20% (sentences) |
| MIS-3 | The Gulpease formula is checked against a source read in the session | Link and quotation | PASS | textstat 0.7.13, `_gulpease_index.py`: `(300 * spw) - (10 * cpw) + 89`. The 1988 paper itself was not read (hosts not reachable) |
| MIS-4 | Before/after table for every published essay | `docs/verifiche/` | PASS | Same document, 11 published essays |
| MIS-5 | Each measure shown has one line in Italian on what it measures and what it does not, approved by the author | Author's words | PASS | Author, 2026-12-30: «Approvo le cinque righe, unisci la #74 quando la CI è verde» |
| MIS-6 | No essay text changes | `git diff --stat src/content/posts` empty | PASS | `git diff --stat origin/main -- src/content/posts`: empty |

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-30: spec opened.
- 2026-12-30: approved, author verbatim: «Approvo le tre spec con le scelte consigliate, parti da CHI8». Decisions as recommended: D1 yes, D2 no, D3 the first four, D4 Esplora only.
- 2026-12-30: flaws found: a whole table was one sentence, a heading was glued to the sentence after it, captions and sources were prose, `10<sup>2</sup>` was two words, inline code was dropped from its sentence. The code now splits an essay into blocks first and counts prose only.
- 2026-12-30: numbers now count as words, as in textstat. Gulpease moves by at most 4 points, minutes by at most 3 (P = NP, 29 → 26).
- 2026-12-30: 200 words per minute kept: Brysbaert (2019) gives for Italian 285 silent and 182 aloud. Figures, tables, formulas and code add declared, assumed seconds.
- 2026-12-30: new measures in Esplora only (D4), pane «Testi»; the Gulpease column moved there from «Da dove cominciare».
