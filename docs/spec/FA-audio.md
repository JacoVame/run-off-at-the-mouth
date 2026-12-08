# Phase spec: FA · Musica (site audio)

Status: APPROVED by the author on 2026-12-07 (criteria and decisions)   ·   Roadmap: docs/ROADMAP.md   ·   Date opened: 2026-12-07

Phase ID "FA" is provisional: naming and placement in the roadmap are the author's call (author decision 2026-12-07:
this phase closes before F3).

## Objective (one sentence)

The audio control wired in F4c-e plays, on the reader's press only, three whole Creative Commons albums chosen by the
author, self-hosted as OGG Vorbis, in a loop, with every track credited.

## Author decisions so far (2026-12-07)

- Instrumental music in the style of 65daysofstatic, *Wild Light*.
- YouTube streaming rejected (route B): the YouTube API Services Developer Policies forbid separating the audio from
  the video of YouTube content, and embedded players need a visible viewport of at least 200×200 px (sources found by
  search on 2026-12-07; the verbatim text was not read because developers.google.com was not reachable). Route B:
  Creative Commons music, self-hosted, no third parties.
- Whole albums in a loop; format OGG at 128 kbps.
- Albums chosen after listening: Remote · *Sub Rosa*; Björn & Gorden · *Electrr*; Dream Youth · *Thus restoring it*.

## Source material (retrieved 2026-12-07 from Free Music Archive)

Licence read on each track's own FMA page. Durations measured with ffprobe on the downloaded MP3. Loudness is the
EBU R128 integrated value measured with ffmpeg `ebur128` on the OGG.

| # | Artist · album | Track | Licence | Duration | OGG bytes | LUFS |
|---|---|---|---|---|---|---|
| 1 | Remote · Sub Rosa | All God's Creatures Are Animals | CC BY-SA 3.0 | 6:42 | 5 353 244 | −13.3 |
| 2 | Remote · Sub Rosa | Where Some Are Lost, Others Are Found | CC BY-SA 3.0 | 8:09 | 6 811 950 | −16.2 |
| 3 | Remote · Sub Rosa | Old Oaks and New Borns | CC BY-SA 3.0 | 4:29 | 4 390 791 | −16.4 |
| 4 | Remote · Sub Rosa | Sub Rosa | CC BY-SA 3.0 | 6:27 | 5 301 265 | −13.8 |
| 5 | Remote · Sub Rosa | The End of Winter | CC BY-SA 3.0 | 4:08 | 3 424 401 | −13.1 |
| 6 | Björn & Gorden · Electrr | II | CC BY-NC-SA 3.0 | 3:12 | 2 705 536 | −7.8 |
| 7 | Björn & Gorden · Electrr | III | CC BY-NC-SA 3.0 | 2:42 | 2 099 070 | −9.0 |
| 8 | Björn & Gorden · Electrr | IV | CC BY-NC-SA 3.0 | 2:26 | 1 990 164 | −8.9 |
| 9 | Björn & Gorden · Electrr | V | CC BY-NC-SA 3.0 | 2:29 | 1 979 670 | −10.4 |
| 10 | Björn & Gorden · Electrr | VI | CC BY-NC-SA 3.0 | 3:27 | 2 860 397 | −11.7 |
| 11 | Björn & Gorden · Electrr | II (The Starry Tides Remix) | CC BY-NC-SA 3.0 | 1:52 | 1 587 338 | −19.6 |
| 12 | Dream Youth · Thus restoring it | Endurance | CC BY-NC-SA 3.0 | 3:57 | 3 565 617 | −7.2 |
| 13 | Dream Youth · Thus restoring it | A / P | CC BY-NC-SA 4.0 | 4:24 | 3 813 007 | −7.6 |
| 14 | Dream Youth · Thus restoring it | Genetics | CC BY-NC-SA 3.0 | 4:28 | 3 659 618 | −10.2 |
| 15 | Dream Youth · Thus restoring it | Sin Miedo | CC BY-NC-SA 3.0 | 5:52 | 4 266 329 | −10.7 |

Total: 64:43 of music, 53 808 397 bytes of OGG (libvorbis, `-b:a 128k`, 44.1 kHz stereo, embedded cover art and
tags removed). The current `dist` is 5.4 MB.

Licence basis (legal code read on creativecommons.org, 2026-12-07):
- Transcoding to OGG is allowed. CC 4.0 §2(a)(4): «to make technical modifications necessary to do so»; such
  modifications «never produces Adapted Material». CC 3.0 §3: «the right to make such modifications as are
  technically necessary to exercise the rights in other media and formats».
- Playing a track unmodified, in a loop, is not an adaptation, so the SA terms do not attach to the site.
- NC holds: the site is personal and non-profit, with no advertising.
- BY: each track needs its credit (author, title, licence with link, source link).
- Playback-time volume (the `volume` property) does not change the file, so it is not an adaptation.

GitHub limits (docs.github.com, 2026-12-07): Pages sites «may be no larger than 1 GB»; the recommended repository
size is under 1 GB; GitHub blocks files over 100 MiB.

## Decisions (author)

Answered by the author on 2026-12-07: FA-D1 (a), FA-D2 keep, FA-D3 (b), FA-D4 (a), FA-D5 (a), FA-D6 yes.


| # | Decision | Options | Agent recommendation | Author's choice |
|---|---|---|---|---|
| FA-D1 | Loop order | (a) album by album, as in the table; (b) another album order; (c) shuffle | (a) or (b): whole albums in sequence keep each album's arc | (a) album by album: Remote, Björn & Gorden, Dream Youth |
| FA-D2 | Electrr track 11, the remix, at −19.6 LUFS (about 10 dB quieter than the rest of the album) | keep / drop | Your ear decides | keep |
| FA-D3 | Loudness: the albums differ (Remote about −14, the others about −9 LUFS) | (a) none; (b) per-track playback volume to a common target, attenuation only, files untouched | (b): no jump in volume between albums, no change to the files | (b) |
| FA-D4 | Where the 54 MB live | (a) in the repository under `public/audio/` (stays in history for good); (b) Git LFS; (c) GitHub release assets fetched at build time | (a): well under the limits, and the simplest build; re-encoding later would add to history | (a) `public/audio/` |
| FA-D5 | Credits | (a) colophon section «Musica» plus a link from the audio control; (b) also the current track's name next to the control | (a); (b) costs header space at 320 px (F4c-33) | (a) |
| FA-D6 | After a page change | resume the same track at the saved position (extends F4c-31) | yes | yes |

## Scope

In: playlist manifest, OGG files, playlist loop in `AudioControl.astro`, resume across pages, credits, `check-dist`
rule 7 rewritten for real tracks, tests, the visual references that change because the control becomes visible.
Out (explicitly): any third-party player or request; streaming services; visualisers; per-article music; analytics.

## Acceptance criteria (proposed: each binary, each with a verification)

| # | Criterion | How to verify (command / measure) | Result | Evidence |
|---|---|---|---|---|
| FA-1 | The manifest (`src/lib/audio.ts`) lists exactly the approved tracks in the approved order; each entry has artist, album, title, FMA page, licence, and the sha256 of the source MP3 and of the OGG | unit test against the table above; `check-dist`: files in `dist/audio` = manifest, same sha256 | PASS | CI run 47991177250 on ad97a73 |
| FA-2 | Every file is OGG Vorbis, 44.1 kHz, stereo, nominal 128 kbps, without embedded pictures; total ≤ 55 MB | unit test that parses the Vorbis identification header; size sum | PASS | CI run 47991177250 on ad97a73 |
| FA-3 | Every track is credited (author, album, title, licence with link, FMA link) on the colophon; the audio control links to the credits | `check-dist`: each manifest entry present on `/colophon/` | PASS | CI run 47991177250 on ad97a73 |
| FA-4 | When a track ends the next one starts; after the last, the first | Playwright on the fixture (short silent tracks): `ended` → next `src`, last → first | PASS | CI run 47991177250 on ad97a73 |
| FA-5 | Nothing plays and nothing is downloaded before the press; after it, only the current track is requested | Playwright: 0 audio requests and 0 `play()` before the click; 1 request after | PASS | CI run 47991177250 on ad97a73 |
| FA-6 | After a page change, «Audio: riprendi» resumes the same track at the saved position (FA-D6) | Playwright on the fixture: track index and time kept, ±0.5 s | PASS | CI run 47991177250 on ad97a73 |
| FA-7 | Per-track playback volume (FA-D3 b): every track louder than the target (proposed −16 LUFS) plays at the target ±1 LU; quieter tracks play at full volume (the `volume` property cannot exceed 1, so they are not raised); files unchanged | unit test: volume = min(1, 10^((target − LUFS)/20)); sha256 unchanged | PASS | CI run 47991177250 on ad97a73 |
| FA-8 | F4c-10, F4c-19, F4c-31, F4c-33 still pass with the real control in production (mute remembered, Movimento, one header row 320–1600 px) | existing Playwright tests, run on the built site too | PASS | CI run 47991177250 on ad97a73 |
| FA-9 | JS budgets of F4c still hold (home ≤ 25 KB, reading ≤ 35 KB gzip) | `check-dist` budget line | PASS | CI run 47991177250 on ad97a73 |
| FA-10 | No third-party request for audio: every audio URL is same-origin | `check-dist`: no external URL in the manifest or the pages | PASS | CI run 47991177250 on ad97a73 |
| FA-11 | Lighthouse accessibility ≥ 95 and axe without errors, with the control visible, in 3 themes | Lighthouse 12.8.2 + axe on home, article, Esplora | PASS | axe: CI run 47991177250 on ad97a73; Lighthouse 12.8.2: 100 locally on home, article, Esplora, colophon (mobile and desktop) |

## Constraints
- Language: agent-facing files in English; human-facing text in Italian.
- Never invent content, relations or data: stop and ask the author.
- Technical claims anchored to files/lines or sources.
- The files are never altered beyond the technical transcoding (no edits, no normalisation baked into the audio).

## Definition of Done gate
All criteria PASS with evidence, or explicitly tagged NOT-DONE in docs/ROADMAP.md. No silent downgrades.

## Findings log (append-only, dated, never revisionist)
- 2026-12-07: Author's choices recorded (FA-D1…D6). Consequence of FA-D3 (b) with attenuation only: with a −16 LUFS target, 12 tracks are lowered (by up to 8.8 dB, «Endurance»); «Where Some Are Lost…» (−16.2) and «Old Oaks…» (−16.4) stay within 0.4 dB; the remix (−19.6) stays 3.6 dB below the rest. Raising it would need gain above 1 (Web Audio), with a clipping risk not measured; not proposed.
- 2026-12-07: Draft. Sources were reached after the author approved environment hosts freemusicarchive.org,
  creativecommons.org and files.freemusicarchive.org. The MP3 sources were downloaded to the session scratchpad only;
  nothing is committed until the author approves this spec. The style match rests on the author's listening:
  the agent cannot hear the tracks, and FMA genre tags are the only machine-readable hint. Vocals were not checked.
- 2026-12-08: Author decision (option a): the «Opzioni» breakpoint moves from 53rem to 60rem, because on the CI runner the site name still wrapped at 880 px with 53rem (job 147034505983). Recorded in spec F4c.
- 2026-12-08: All criteria PASS. CI run 47991177250 (ad97a73): unit tests 68/68, check-dist OK (audio 15 tracks, 53.8 MB, sha256 = manifest; JS max 15.41 KB gzip), Playwright 185 passed against references regenerated on the runner (860d429); F4c-22 heights 76 px at every width 320–1600; after the press the built site requests only /audio/remote-sub-rosa-01.ogg. Lighthouse is a local measurement, not run in CI.
