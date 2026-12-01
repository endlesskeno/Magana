# Audio: where it comes from and how clips are made

## Sources

| Source | What | Files | Licence |
|---|---|---|---|
| **FSI Hausa Basic Course** (US Foreign Service Institute, 1963) | Nigerian (Kano) Hausa, native speakers, with a 418-page student book that marks tone and vowel length | `app/audio/ha/fsi/fsi-unit-01…10.mp3` (only Units 1–10 of 30 still have audio), `app/books/fsi-hausa-student-text.pdf` | US-government work; the hosting site states its courses are public domain |
| **Peace Corps Hausa (Niger)** | 24 practical lessons: greetings, days, numbers, food, prices, question words | `app/audio/ha/pc/pc-lesson-01…24.mp3`, `app/books/peace-corps-hausa-lessons.pdf` | US-government work |

Downloaded 29 Nov 2026 from fsi-language-courses.org. Originals are kept untouched in `sources/`.

Rejected: **Mozilla Common Voice Hausa** (its terms forbid re-sharing the clips, and the sentences aren't learner material);
**African Storybook read-alouds** (no Hausa audio exists).

## How sentence clips are cut

Nobody has hand-checked the clips by ear yet — they were found automatically:

1. The FSI book is scanned images. `tools/Render-PdfPages.ps1` turns pages into pictures (using Windows' built-in PDF engine) so the
   "Basic Sentences" of each unit can be read and listed in order.
2. The recording is split wherever there is a pause longer than 0.9 s (loudness above 3% of the range counts as speech).
3. FSI recordings follow the book exactly: a short announcement, then **every word and sentence spoken twice** with a pause to repeat.
   So the pieces come in pairs of nearly equal length, in book order. Long pairs line up with full sentences, short pairs with single words.
   If the pair pattern doesn't hold, the unit is skipped rather than guessed.
4. The clip's start/end times go into `app/js/data/hausa.js` as `audio: fsi2(21.76, 22.86)` (unit 2, seconds).

| FSI unit | Book pages | Pattern | Used in Magana |
|---|---|---|---|
| 1 Greetings | 1–2 | clean pairs | Unit 0 (10 clips) |
| 2 Any news? | 14–15 | clean pairs | Units 2–3 |
| 3 Directions | 23–24 | clean pairs | Units 0, 2, 3 |
| 10 Go to market | 103–104 | clean pairs | Units 2–3 |
| 4–9 | 32, 45, 58, 71, 83, 94 | not yet checked | next candidates |

The **Listen & Repeat** player uses the same pause detection, live on the phone, so every recording can be practised
phrase by phrase even where sentences haven't been matched.

**If a clip sounds wrong:** flag it with ⚑ during a session. The flagged list is in the Progress tab — tell me which ones and I'll fix the times.

## Adding more native audio later

- **FSI Units 4–9:** same method as above — read the Basic Sentences pages, check the pair pattern, add clips.
- **Your own recordings:** the planned "My sentences" feature will let you record a friend saying a sentence on your phone.
- **Peace Corps lessons** have an English narrator mixed in, so they work best in the Listen & Repeat player rather than as sentence clips.
