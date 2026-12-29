# Phase spec: LEGGI2 · Every section of every essay reachable

Status: DONE (2026-12-28)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-28

## Objective (one sentence)

In the paged reader every section of every published essay is reachable, in order, with the section controls and the
index, and the index always lands on the page that holds the section's heading, at desktop, tablet and phone sizes.

## Source

Author's whole-site review of 2026-12-28, «Pagina Leggi», item 3: «Da verificare il contenuto dei saggi rispetto agli
anchors di navigazione: ad esempio in alcuni articoli come "Migliore di chi?" alcune sezioni vengono saltate - in questo
caso "Il codice" sezione 13 non è presente. In altri articoli alcune sezioni si sovrappongono; insomma va rivista
l'impaginazione di ogni saggio per verificare che siano tutti leggibili.»

## Scope
In: how `src/pages/p/[...slug].astro` computes pages and sections (page step, section starts, current section, ↓/↑,
index, status line), its tests, a marker on the current heading when a page holds several section starts.
Out (explicitly): essay wording (approved 2026-12-27, PRs 53-54); the continuous flow itself (F4e-3, author decision
2026-12-08, unchanged); the wheel and swipe gestures, text selection, header (phase RV28A, PR #59); Esplora panels.

## Diagnosis (measured on main 35f39cb, built site, motion off)

Two causes, both in the reader script:

1. **Page step rounded.** `step = flow.clientWidth + gap`. `clientWidth` rounds the column width to a whole pixel, so
   the computed position of a heading drifts by a fraction of a pixel per page; past a few pages a heading at the top of
   page N is attributed to page N-1. The index (and ↓) then turns to the page *before* the section: the heading is not
   on screen («"Il codice" non è presente») and the page shown is the end of the previous section («si sovrappongono»).
   On main, clicking each index entry and checking that its heading is on the page shown: wrong in all 11 essays at
   1536, 1440 and 1366 px wide, in 8 of 11 at 1920 and 820 px (up to 8 sections per essay, always the later ones);
   right at 1280×720 and on phones (390, 412, 360).
2. **Sections sharing a page.** With the continuous flow several sections can start on one page. ↓ went to "the next
   page that starts a section" and the status showed the last section that started on the page, so the sections in
   between were never current: «Migliore di chi?» at 1920×1080 skipped «Il dado» and «Il codice»; 26 essay × size
   combinations skipped 1-3 sections (1280-1920 px and 820 px; none on phones).

Source vs rendered: every `h2` of every essay source is in the sections index at every size (no heading lost); no
content clipped by the page box and no block overlapping another (checked per page, see finding 2026-12-28).

## Fix

- `step` = the column's exact width (`getBoundingClientRect().width`) + gap; positions read with half a gap of slack.
- A current section `cur`, kept apart from the page. Turning a page makes current the first section that starts on it,
  else the one that runs through it. ↓ = next section, ↑ = start of the current section, else the previous one: one
  section per step, also on a shared page (no turn then; the current heading is underlined in the link colour).
- «Inizio» also when the first heading is on page 1 but text comes before it.
- Section page count ends at the page before the next heading only when that heading opens its page.

## Acceptance criteria

| # | Criterion | How to verify | Result | Evidence |
|---|---|---|---|---|
| LEGGI2-1 | Every published essay, at 1920×1080, 1440×900, 1280×720, 820×1180, 390×844, 360×740: ↓ from the start visits sections 1…N in order and ↑ from the end N…1 | `tests/visual/leggi2.spec.ts` | PASS | `test` and `visual` green on 024a331, [CI 52366179491](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52366179491) |
| LEGGI2-2 | The current section's heading is on the page shown after each ↓, and every source `h2` is in the index | same test | PASS | [CI 52366179491](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52366179491) |
| LEGGI2-3 | Each index entry makes that section current (status «Sezione i/N»), also on a shared page | same test | PASS | [CI 52366179491](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52366179491) |
| LEGGI2-4 | F4e-4 (menu in sync with the page) still holds with the shared-page rule; F4e-3, F4c-6…9 unchanged | `f4e.spec.ts`, `reader.spec.ts` | PASS | [CI 52366179491](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52366179491); visual references unchanged |
| LEGGI2-5 | Index lands on the heading's page for all 11 essays at 9 sizes (1920, 1536, 1440, 1366, 1280, 820, 412, 390, 360 wide) | audit script (finding 2026-12-28) | PASS | 0 misses (main: 49 essay × size combinations with misses) |
| LEGGI2-6 | Screenshots in the 3 themes, desktop and phone, no horizontal overflow | Playwright screenshots | PASS | `leggi2-*.png` in the project files; overflow 0 |
| LEGGI2-7 | Pagination recomputes when the panel width changes | `ResizeObserver` on the page box (unchanged), plus audit at 9 widths | PASS | `relayout()` on resize; the step is read at every layout |
| LEGGI2-8 | The author approves | author's review | PASS | Approved by the author on 2026-12-28 («Approvo»), in the project thread |

## Constraints
- Language: agent-facing files in English; human-facing text in Italian.
- Never invent content, relations or data: stop and ask the author.

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-28: audit of the 11 published essays on main (35f39cb) at 9 viewports, motion off. Skipped sections with ↓
  (cause 2): fhd: bottone (2), test (2), legami (1), fiume (2), migliore («Il dado», «Il codice»), riemann (1), giro (1);
  1536: bottone (2), telecomando (1), terzo mondo (1), test (1), vuoto (1), fiume (2); 1440: bottone (2), telecomando (1),
  test (2), fiume (2); 1280×720: fiume (1); 820: bottone (2), telecomando (1), test (2), legami (1), fiume (1),
  migliore (1), riemann (3), giro (1). Index landing one page early (cause 1): 49 essay × size
  combinations (all 11 essays at 1536, 1440, 1366; 8 at 1920 and 820); per-section list in the PR description. Phones: no miss of either kind. After the fix: 0 skips, 0 early landings,
  0 clipped or overlapping blocks at all 9 sizes.
- 2026-12-28: the F4e-4 test encoded the old rule (the menu shows the *last* section that starts on the page); it now
  accepts any section whose heading is on the page shown, and otherwise the last one started before it.
- 2026-12-28: CI on 024a331 green (`test`, `visual`, all screenshot comparisons included): [CI 52366179491](https://github.com/JacoVame/run-off-at-the-mouth/actions/runs/52366179491). The 24 local screenshot diffs were local font rendering only; no reference refresh needed.
