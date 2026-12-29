# Phase spec: CON · «Contatti», a contact page with a form not yet connected

Status: DONE (13/13 PASS, 2026-12-29; spec approved by the author on 2026-12-28)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-28

## Objective (one sentence)
Replace the «Contatti» section of `/chi/` with a page of its own, in the site's style, holding a contact form (name and surname, email, notes) that sends nothing today and has exactly one place where real sending will be plugged in later.

## Background (author, 2026-12-28, verbatim)
Whole-site review, «Chi sono», item 9: «I "Contatti" vanno tolti e va inserita una pagina - che rispetti lo stile del blog/sito - con una form di "contact me" con nome/cognome/email e note; al momento senza logica, ma prevista per invio reale di contatti e note».
Closing line: «Decidi tu come suddividere piani e fasi, parallellizza il più possibile e chiedi per ogni dubbio, non inventare.»

Measured before the change (main at 35f39cb):
- The only contact on the site is `CONTATTI` in `src/data/chi/testi.ts:64`: one link, GitHub profile `https://github.com/JacoVame`, with `rel="me"`, rendered by the «Contatti» section of `src/pages/chi/[...index].astro:186-189`. Decision CHI-D4 (2026-12-12): «GitHub only, no email, no LinkedIn».
- No other page links the GitHub profile. `REPO_URL` (`src/lib/doc.ts:12`) points to this site's repository, not to the profile.
- Removing the section from `/chi/` therefore leaves the GitHub profile nowhere on the site (question CON-D1).

## Scope
In:
- New page `/contatti/` (Italian copy, `Base` layout, reading column `.measure`, existing tokens only, 3 themes).
- A form with three fields: name and surname, email, notes (CON-D2 decides one or two name fields). Native labels, `autocomplete` tokens, `required` and native validation; no custom widgets.
- **No data leaves the browser and nothing is stored.** The form uses `method="dialog"`: per the HTML standard a dialog-method form with no `<dialog>` ancestor does nothing on submit, so no request is made even without JavaScript. No `action`, no `fetch`, no `localStorage`/`sessionStorage`/cookies for the fields.
- **One plug-in point.** `src/lib/contact/send.ts` exports a `ContactMessage` type and a `ContactSender` interface, plus the only implementation today, `notConnected`, which returns `{ ok: false, reason: 'not-connected' }` without side effects. The page script (`src/scripts/contact.ts`) validates, calls `sender.send(message)` and shows the result. Going live = writing a real `ContactSender` and switching one import; the page and the script do not change.
- On submit today the page says, in a live region, that the form is not active yet and nothing was sent (CON-D3 wording). It never says the message was sent.
- `/chi/`: the «Contatti» section is removed; one link to `/contatti/` takes its place (CON-D4). `CONTATTI` in `testi.ts` follows CON-D1.
- Tests (`tests/visual/contatti.spec.ts`, unit test for `send.ts`), visual references on the runner, ROADMAP phase and findings.

Out (explicitly):
- Choosing, signing up for or configuring any sending service, server, worker or mailbox.
- Privacy notice text (informativa). It will be needed when sending goes live (the form collects personal data: name, email); the legal text is the author's (CON-D5). This phase does not write it.
- Anti-spam measures (they depend on the future service).
- Header navigation: not touched (another thread is changing the header). Footer: CON-D4.
- The `OFFLINE` file.

## Decisions of the author (2026-12-28: «ok» to every proposal below)
| # | Question | Decision (proposed by the agent, approved by the author) |
|---|---|---|
| CON-D1 | The GitHub profile link would disappear from the site. Keep it on `/contatti/`, under the form? | Keep it, with `rel="me"`, one line under the form |
| CON-D2 | «nome/cognome»: one field «Nome e cognome» or two fields «Nome» and «Cognome»? | Two fields, both required |
| CON-D3 | Copy: page title, one intro sentence, field labels, button, the «not active» message | Title «Contatti»; intro «Per scrivermi una nota, un'idea o una correzione.»; labels «Nome», «Cognome», «Email», «Note»; button «Invia»; message «Il modulo non è ancora attivo: il messaggio non è stato inviato e nessun dato è uscito dal browser.» |
| CON-D4 | Where the page is linked | On `/chi/`, where «Contatti» was; plus one footer link «Contatti» after «Chi sono» |
| CON-D5 | Privacy notice when sending goes live | Raised now; written by the author (or their adviser) in the phase that connects sending, before it goes live |

## Acceptance criteria (each binary, each with a verification command or measurement)

| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| CON-1 | `/contatti/` is built, with the form's fields, each with a visible `<label>` and the right `autocomplete` | `npx astro build`; `contatti.spec.ts` CON-1 | PASS | 2026-12-28: `contatti.spec.ts` CON-1 green locally; `dist/contatti/index.html` built |
| CON-2 | Submitting a valid form makes no network request, with and without JS, and writes nothing to storage or cookies | `contatti.spec.ts` CON-2: request log empty after submit; `localStorage`, `sessionStorage`, `document.cookie` unchanged | PASS | 2026-12-28: `contatti.spec.ts` CON-2/CON-3 green locally, JS on and off: 0 requests after submit, URL unchanged, storage and cookies unchanged |
| CON-3 | After submit the page says it was not sent (live region); the word «inviato» never appears without «non» | `contatti.spec.ts` CON-3 | PASS | 2026-12-28: `contatti.spec.ts` CON-2/CON-3 green locally: the live region says the approved CON-D3 message |
| CON-4 | Empty or malformed fields are refused by native validation and the sender is not called | `contatti.spec.ts` CON-4 | PASS | 2026-12-28: `contatti.spec.ts` CON-4 green locally (valueMissing, typeMismatch, notes of spaces refused); `tests/contact.test.ts` CON-4 |
| CON-5 | Real sending plugs in at one place: the page script imports a `ContactSender` only from `src/lib/contact/send.ts`; `notConnected` has no side effects | `npm test` (unit test on `send.ts`); `grep -rn "contact/send" src` = 1 importer | PASS | 2026-12-28: `npm test` 103/103; `tests/contact.test.ts` CON-5: `sender === notConnected`, no fetch or storage touched, only `src/scripts/contact.ts` imports it |
| CON-6 | `/chi/` has no «Contatti» section and links `/contatti/`; CHI-11 still holds | `chi.spec.ts` updated; `node scripts/check-dist.mjs` | PASS | 2026-12-28: `contatti.spec.ts` CON-6 and `chi.spec.ts` 7/7 green locally; `check-dist` OK (CHI-11 rules included) |
| CON-7 | No horizontal overflow 320–1600 px in 3 themes; axe 0 violations; contrast as the rest of the site | `contatti.spec.ts` CON-7; `node scripts/check-contrast.mjs` | PASS | 2026-12-28: `contatti.spec.ts` CON-7 green locally (overflow ≤ 0 at 320–1600 px, axe 0 violations, 3 themes); `check-contrast.mjs` 0 errors, rows «CON …» minimum 3.74:1 (Ambra border) |
| CON-8 | No third-party request, no new dependency | `check-dist` OK; `git diff origin/main -- package.json` adds no dependency | PASS | 2026-12-28: `check-dist` OK (no third-party resource); `package.json` changes only the `test` script |
| CON-9 | Visual references for `/contatti/` (3 themes × 390 and 1280 px) generated on the runner | workflow *Update visual references*; job `visual` green | PASS | 2026-12-28: references from the runner (e3ecbc8); Test run 52364569051 on 9fd780b green, jobs `visual` included |
| CON-10 | The author approves the page in the 3 themes (2026-12-28: «La scheda contatti è ok», with the CON-11/12 changes) | Author's message | PASS | 2026-12-29: author, after the glass card, faster pulses and denser circuit (video and screenshots in the project thread): «Vai col merge» |
| CON-11 | The content sits on a card raised over the page (surface, border, shadow); the watermark is `aria-hidden` and behind the text | `contatti.spec.ts` CON-11; screenshots in 3 themes | PASS | 2026-12-28: `contatti.spec.ts` CON-11 green locally; screenshots in 3 themes in the project thread |
| CON-12 | With motion on, a few traces light up at random times (at most 4 at once) as a pulse running from pad to pad; with a glow; with motion off or `prefers-reduced-motion`, none; no request | `contatti.spec.ts` CON-12 | PASS | 2026-12-28: `contatti.spec.ts` CON-12 green locally: motion on, 1 to 3 traces lit over 4 s; motion off, 0; no request |
| CON-13 | CON-7 still holds with the card and the watermark (overflow, axe, contrast of text on the card's surface); JS within budget | `contatti.spec.ts` CON-7; `check-contrast.mjs`; `check-dist` | PASS | 2026-12-28: `contatti.spec.ts` CON-7 green locally with card and watermark; `check-contrast.mjs` 0 errors (text on the card uses fg, muted and link on surface, rows already checked); `check-dist` OK, JS within budget |

## Constraints
- Language: agent-facing files in English; human-facing text in Italian.
- Never invent content, relations or data: stop and ask the author. Copy in CON-D3 is a proposal until approved.
- Technical claims anchored to files/lines or sources.

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-28: spec drafted from the author's review item 9. The GitHub profile is linked only from `/chi/` (CON-D1). Awaiting approval before coding (rule 1).
- 2026-12-28: `method="dialog"` checked in the session's Chromium (Playwright, local HTTP server logging every request): a valid submit made no request, with JS on and off, and the URL did not change.
- 2026-12-28: the author approved the spec and every proposal CON-D1…D5 in the project thread: «ok». Coding started.
- 2026-12-28: on /chi/ the link to the new page reads «Contatti» (the approved page title), so no new copy was written there. The footer link is added on every page, after «Chi sono»; that changes every page's footer, so the visual references are regenerated on the runner.
- 2026-12-28: visual references regenerated on the runner (commit e3ecbc8, workflow *Update visual references* run 52363084376): 6 new `contatti-*` and 43 others whose footer gained «Contatti». Before them the job `visual` failed only on the 6 missing `contatti-*` references (run 52363080010, 282 passed).
- 2026-12-28: author on the screenshots: «La scheda contatti è ok, ma rendila più sospesa come fosse appoggiata sulla pagina, aggiungi uno sfondo in filigrana che rappresenta dei circuiti elettrici digitali in cui a tempo ed in modo randomico vengano evidenziati solo alcuni tratti del circuito, come passaggio di energia tra un contatto ed un altro. Il resto è ok.» Added CON-11..13. The whole content (title, intro, form, GitHub link) is on the card, so no text sits over the watermark. Watermark: `src/components/CircuitBg.astro` (build-time, seeded); pulses: `src/scripts/circuitPulse.ts`, only with motion on (the site's motion switch, which defaults to `prefers-reduced-motion`).
- 2026-12-28: references regenerated on the runner after the card and watermark (commit 1f2a34a): 6 `contatti-*`, plus `home` and `leggi` references the runner re-rendered (not touched by this change). Before them the job `visual` failed only on `contatti-*-390` (run 52367396085).
- 2026-12-28: author: «La scheda contatti deve essere quasi 3D, deve avere del glassomorfismo e far trasparire lo sfondo. Animazione più veloce e con un bagliore nel movimento. Circuiti leggermente più fitti.» Card: frosted glass (82% surface, `backdrop-filter: blur(3px) saturate(1.5)`), sheen, lit top edge, visible slab thickness and layered shadows. A tilt in perspective was tried and dropped: it blurred the text in the screenshot. 82% is the least surface that keeps text, secondary text and links ≥ 4.5:1 with a solid pulse colour under the glass (72%: 3.40:1 minimum; rows «CON vetro …» in `check-contrast.mjs`). Pulses: 0.6–1.2 s, every 0.35–1.1 s, at most 4 at once, a blurred halo under a glowing core. Grid 20 instead of 24, up to 90 traces instead of 46. Criteria CON-11..13 re-verified locally after the change (`contatti.spec.ts` 8/8, contrast 0 errors, `check-dist` OK).
- 2026-12-28: main merged into the branch (ROADMAP conflict with LEGGI2: both sections kept). Test run 52372257966 on ae8b130 green with the glass card's references (e8e727a); references regenerated again after the merge (4702b40).
- 2026-12-29: author approved the last version: «Vai col merge». main merged again (EX and LEGGI2 sections kept in the ROADMAP; Esplora references taken from main, then regenerated on the runner).
- 2026-12-29: references regenerated on the runner after the last merge of main (6e8d986).
