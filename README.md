# Magana

*Magana jari ce* — speech is wealth.

A personal language-learning app for **Hausa → French → Arabic**, one at a time.
Built on the Language Transfer "thinking method", real native-speaker audio, culture as the reward,
and a consistency system designed for lazy days. No accounts, no servers, no API keys, no cost.

## Folder map

| Folder | What's inside |
|---|---|
| `app/` | **The app itself.** This whole folder is what gets uploaded to put Magana on your phone. |
| `app/js/data/hausa.js` | The Hausa lessons (units, sentences, missions, which audio clip goes with which sentence). |
| `app/js/data/hausa-matrix.js` | The Matrix: every verb's forms written out by hand, and the rules that build sentences from them. |
| `app/js/data/french-matrix.js` | The French Matrix: every verb's forms by hand, the six "when" boxes, and the rules that build sentences. |
| `app/js/data/french.js` | The French units, which go with Language Transfer. `french-audio.js` (generated) says which native recording plays for which line. |
| `app/audio/fr/` | Native French recordings: Tatoeba sentences and Lingua Libre words (credits in `CREDITS.json`). |
| `app/js/data/media.js` | The Culture library: podcasts, series, music and books for every language and level. |
| `app/js/data/audio-library.js` | The list of native recordings in the Listen & Repeat player. |
| `app/audio/ha/` | Native Hausa recordings: FSI Basic Course (10 units) and Peace Corps (24 lessons). |
| `app/books/` | The two course books (PDF) that go with the recordings. |
| `docs/` | The plan, phone setup, the roadmap to advanced levels, and notes on the audio. |
| `sources/` | The original downloads, untouched (kept as a backup). |
| `tools/` | Small scripts used to build things (icons, rendering PDF pages to images). |

## Read these

1. [docs/01-learning-plan.md](docs/01-learning-plan.md) — how we are learning, and why.
2. [docs/02-phone-setup.md](docs/02-phone-setup.md) — put Magana on your Android phone.
3. [docs/03-roadmap-advanced.md](docs/03-roadmap-advanced.md) — what happens after the beginner stage.
4. [docs/04-audio-sources.md](docs/04-audio-sources.md) — where the audio comes from and how more is added.
5. [docs/06-french-course-plan.md](docs/06-french-course-plan.md) — French: how Magana works with Language Transfer.

## Run it on this computer

```powershell
node tools\serve.js 5173 app
```

Then open http://localhost:5173 in a browser.

## Status (2 Dec 2026)

- Hausa: Phase 1 complete: 17 units (0–16) + Reviews 1–3, built "meet it first": 367 New cards + 617 practice steps (build + listen); 327 of 984 steps
  have a native recording. 34 full recordings in Listen & Repeat. Check lessons with `node tools\check-lessons.js`.
- **Stage 2 · Bridge** (Learn tab, and the pink tile on Today): *My sentences* — keep what you hear in real life, with
  its meaning and a friend's recording; it joins your daily reviews — and a 15-minute *listening routine* for
  BBC / DW / VOA / RFI Hausa, with a log and the Stage 2 → 3 can-do check — and a seven-rung *reading ladder*
  that starts with 6 open-licensed picture stories inside the app (`app/js/data/hausa-stories.js`, CC BY 3.0).
- **The Matrix** (Learn tab): a conversation generator — who × when × verb, grown with places, times, "not" and questions,
  plus *Talk about you*. Every sentence comes from a hand-written table and only uses words you've met
  (`node tools\check-matrix.js`); a Hausa speaker can check each pattern and switch off any that isn't natural.
- **Record a friend** (Progress tab): a Hausa speaker records the lines that have no native recording, on your phone; their voice then plays in lessons (offline too). Back up the recordings in Settings.
- **French (Phase 2, started 4 Dec 2026):** Language Transfer is the teacher (its card on Today shows the next track);
  17 Magana units (0–16) + Reviews 1–2 cover the same ground with different sentences, daily reviews and missions — see
  [docs/06-french-course-plan.md](docs/06-french-course-plan.md). Native recordings from Tatoeba and Lingua Libre
  (`node tools\fetch-french-audio.js`); the phone's French voice reads the rest. **The French Matrix**: je / tu / vous / il / elle / on
  × now, past, going to, want, can, must, from 21 verbs (`app/js/data/french-matrix.js`, checked with `node tools\check-matrix.js fr`).
  Stage 2 for French: still to come.
- Arabic: Culture library only (Phase 3).
- The Hausa lessons were written by Claude and **have not yet been checked by a native speaker.**
