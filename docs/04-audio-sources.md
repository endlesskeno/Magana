# Audio: where it comes from and how clips are made

**French** has its own, simpler pipeline: Tatoeba sentence recordings and Lingua Libre word recordings, matched by exact
text with `node tools\fetch-french-audio.js`, plus the phone's French voice for the rest — see
[06-french-course-plan.md](06-french-course-plan.md#audio). Everything below is about **Hausa**.

## Sources

| Source | What | Files | Licence |
|---|---|---|---|
| **FSI Hausa Basic Course** (US Foreign Service Institute, 1963) | Nigerian (Kano) Hausa, native speakers, with a 418-page student book that marks tone and vowel length | `app/audio/ha/fsi/fsi-unit-01…10.mp3` (only Units 1–10 of 30 still have audio), `app/books/fsi-hausa-student-text.pdf` | US-government work; the hosting site states its courses are public domain |
| **Peace Corps Hausa (Niger)** | 24 practical lessons: greetings, days, numbers, food, prices, question words | `app/audio/ha/pc/pc-lesson-01…24.mp3`, `app/books/peace-corps-hausa-lessons.pdf` | US-government work |

| **Lingua Libre / Goethe-Institut Cameroon** (on Wikimedia Commons) | 34 recordings: sannu, barka dai ina kwana, na gode, sai gobe, ruwa, litini, jumma'a, yaya dai, the numbers 1–10, 11, 12, 15, 20–90, 21, 100, 200, 1000, and "lissafin don allah" | `app/audio/ha/commons/*.wav` | CC BY-SA 4.0 — credit shown in the app under each clip; details in `CREDITS.json` |
| **Lingua Libre / Goethe-Institut Cameroon** — market words | kifi, naman sa, kwai, wake, dooya, rogo, dankali, ayaba, kayan lambu, ruwan lemo | `app/audio/ha/commons/food-*.wav` | CC BY-SA 4.0 |
| **Wikimedia Commons** by Gwanki | gida (CC0), kosai (CC BY-SA 4.0) | `app/audio/ha/commons/gida.wav`, `food-kosai.wav` | as listed |
| **Wikimedia Commons**, Hausa Wikipedia volunteers (Unit 10) | inna — Gwanki (CC0); goggo — Bembety (CC0); saurayi — Sadauki11; budurwa, malami, dalibi — Captain1044 (CC BY-SA 4.0) | `app/audio/ha/commons/fam-*.wav / .ogg` | as listed |
| **Wikimedia Commons**, Hausa Wikipedia volunteers (Unit 11) | kaza, masara, mangwaro, lemu, kubewa, kuka, ƙoshi — Bajoga2021; shinkafa, tattasai — Sadauki11 (CC BY-SA 4.0); awara, gero — Gwanki (CC0); fruit juice — Goethe-Institut Cameroon (CC BY-SA 4.0) | `app/audio/ha/commons/food-*` | as listed |
| **Lingua Libre** (Unit 13) | Talata, Laraba, Alhamis, Asabar, Lahadi, da dare, Janairu, Afrilu, Agusta, Disamba — Goethe-Institut Cameroon (CC BY-SA 4.0) | `app/audio/ha/commons/time-*.wav` | as listed |
| **Wikimedia Commons**, Hausa Wikipedia volunteers (Unit 13) | awa, da wuri — Gwanki (CC0); minti — Ahmad0245; lokacin tashi — Captain1044; jira — Abubakr1111 (CC BY-SA 4.0) | `app/audio/ha/commons/time-*` | as listed |
| **Unit 14 (+16)** | wane ne — Goethe-Institut Cameroon via Lingua Libre; gaskiya, kira — Captain1044 (all CC BY-SA 4.0) | `app/audio/ha/commons/q-*` | as listed |
| **Unit 15** | zazzaɓi, wuyansa zafi — Goethe-Institut Cameroon; kai — HausaDictionary (both via Lingua Libre); kunne — Bajoga2021; kafaɗa — Abubakr1111 (all CC BY-SA 4.0) | `app/audio/ha/commons/hl-*` | as listed |
| **Unit 16** | kira, sauraro, kuskure — Captain1044; sifili — Goethe-Institut Cameroon (Lingua Libre); magana jari ce — Anasskoko (all CC BY-SA 4.0); bayani — Gwanki (CC0) | `app/audio/ha/commons/ph-*`, `q-kira.ogg` | as listed |
| **Gap filling** (Dec 2026) — New cards that had no recording | gajiya, tsada, albasa, hannu, haƙori, ido — Sadauki11; mako, mura, waya — Abubakr1111 (CC BY-SA); mai zuwa, babba — Abubakr1111 (CC0); mota, riga, kati — Ibraheem8088; rabi — Aisha Muhammad090; wannan — HausaDictionary (Lingua Libre) (all CC BY-SA 4.0 unless marked) | `app/audio/ha/commons/gap-*` | as listed |
| **Wikimedia Commons**, Hausa Wikipedia volunteers (Unit 12) | baƙin biro, jan biro, sababbin dalibai, sauri, taushi — Captain1044 (CC BY-SA 4.0) | `app/audio/ha/commons/desc-*` | as listed |

FSI and Peace Corps were downloaded 29 Nov 2026 from fsi-language-courses.org (originals untouched in `sources/`).
The Commons files were downloaded 1 Dec 2026 with `tools/fetch_commons_audio.py`, which also writes the credits.
Wikimedia Commons has ~1,300 Hausa recordings in total, mostly names and single words; the script's list can be
extended when later units need more (for example the numbers 1–1000 for Unit 7).

Rejected: **Mozilla Common Voice Hausa** (its terms forbid re-sharing the clips, and the sentences aren't learner material);
**African Storybook read-alouds** (no Hausa audio exists).

## How sentence clips are cut

Nobody has hand-checked the clips by ear yet — they were found automatically:

1. The FSI book is scanned images. `tools/Render-PdfPages.ps1` turns pages into pictures (using Windows' built-in PDF engine) so the
   "Basic Sentences" of each unit can be read and listed in order.
2. The recording is split wherever there is a pause (0.9 s at first; 0.2 s for Units 4, 5 and 7, whose items follow each other more quickly).
   Loudness above 3% of the range counts as speech.
3. FSI recordings follow the book exactly: a short announcement, then **every word and sentence spoken twice** with a pause to repeat.
   So the pieces come in pairs of nearly equal length, in book order. Long pairs line up with full sentences, short pairs with single words.
   If the pair pattern doesn't hold, the unit is skipped rather than guessed.
   **Extra checks (Units 4–8, Dec 2026):** the two takes of each pair are compared by sound (time-warped spectrum distance):
   a real pair scores about 1.6–3, two different items 3.5–8. And each build-up word is searched for inside its full sentence:
   it has to turn up in the right place (*badi* at the end of *Ku nawa za ku Ingila badi?*, *ka zo* at the start of
   *Ka zo da saƙon…*). Finally every cut file is compared with the original stretch of tape.
4. The clip's start/end times go into `app/js/data/hausa.js` as `audio: F2(21.76, 22.86)` (unit 2, seconds).
5. `node tools\cut-clips.js` copies each clip out of the full recording into its own small file in `app/audio/ha/clips/`
   (MP3 frames are copied as they are, no re-encoding). Run it after adding or changing a clip. A phone then downloads
   a 3–10 KB file instead of seeking inside a 6–27 MB recording, which stalled on slow mobile data. All 126 clips together are about 635 KB.

| FSI unit | Book pages | Pattern | Used in Magana |
|---|---|---|---|
| 1 Greetings | 1–2 | clean pairs | Unit 0 (10 clips) |
| 2 Any news? | 14–15 | clean pairs | Units 2–3 |
| 3 Directions | 23–24 | clean pairs | Units 0, 2, 3 |
| 4 *Ina kwana Shehu?* | 32–34 | clean pairs at a 0.2 s split: all 40 items, in order | Units 4, 13, 16 (*ka zo, ya zo, ta zo, sun zo, ƙarfe, saƙo*) |
| 5 *Ku nawa za ku Ingila?* | 45–47 | clean pairs at a 0.2 s split | Units 3, 5, 7, 8, 12 (*yanzu, za ku, nawa, kyau, sabo*) |
| 6 Inquiries | 58–59 | clean pairs | Units 2, 4, 10 (*Barka da asuba, tukuna, uwa, 'ya, uwarta…*) |
| 7 More inquiries | 71–72 | pairs are clean, but their lengths don't fit the book after *yauwa* | Unit 0 (sannu, Sannu da aiki, yauwa) only — the rest not guessed |
| 8 *Zan zo gidanka gobe* | 83–84 | pairs, with a short marker sound between some | Units 0, 1, 3, 5, 14, 15 |
| 9 *Za ku je gaida sarki?* | 94–95 | clean pairs | Unit 6 (the negative future) |
| 10 Go to market | 103–104 | clean pairs | Units 2–3 |

*Ka zo?* is asked as a question in the lesson, while the tape says the plain statement "you came"; the words are the same,
so the clip is used, with a note on the step. Left out on purpose: *mata* (Unit 8, ambiguous) and *komai, taro, Ba ka zo ba?* (Unit 7, unconfirmed).

The single-word "build-up" recordings in each FSI unit are what the **New cards** play.

The **Listen & Repeat** player uses the same pause detection, live on the phone, so every recording can be practised
phrase by phrase even where sentences haven't been matched.

**If a clip sounds wrong:** flag it with ⚑ during a session. The flagged list is in the Progress tab — tell me which ones and I'll fix the times.

## Adding more native audio later

- **FSI Units 1–10** have now been matched against every lesson step without audio (2 Dec 2026). New lessons can be matched the
  same way: read the Basic Sentences pages, check the pair pattern, add clips. Units 11–30 have no surviving audio.
- **Your friends' recordings:** Progress → *Record a friend* — a Hausa speaker records the lines that have no native recording, on your phone (see `docs/05-hausa-course-plan.md`). They play in lessons marked 🎙.
- **Peace Corps lessons** have an English narrator mixed in, so they work best in the Listen & Repeat player rather than as sentence clips.
