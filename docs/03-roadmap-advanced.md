# Moving to advanced levels

The method changes as you grow. At the start you **build** sentences from patterns (thinking method).
In the middle you **take in** large amounts of real language and **mine** it for sentences.
At the top you **use** the language for real things — work, books, debate — and the app becomes your tracker.

## The four stages (same for all three languages)

| Stage | Level | Main activity | What Magana adds |
|---|---|---|---|
| 1 · Foundation | A1–A2 | Thinking-method units, native audio, daily missions | ✅ Hausa Units 0–16 + Reviews 1–3, Listen & Repeat, the Matrix |
| 2 · Bridge | A2–B1 | Learner audio + simple native content, **sentence mining** | ✅ "My sentences", listening routine, reading ladder, can-do check |
| 3 · Independence | B1–B2 | Native series, news, weekly conversation, writing | conversation prompts, writing journal, can-do checks |
| 4 · Mastery | C1+ | Literature, proverbs, work in the language | tracker for books/series, advanced review |

### How you know it's time to move up

Each stage ends with a **can-do check**, not a test:
- **Foundation → Bridge (Hausa):** you can hold a 5-minute everyday conversation (greetings, family, what you're doing, where you're going, prices) with a Hausa speaker, without English. Record it.
- **Bridge → Independence:** you follow the gist of a BBC Hausa clip on the second listen, and you can tell a friend what happened yesterday.
- **Independence → Mastery:** you watch a Kannywood episode without subtitles and could summarise it; you can argue an opinion.

The monthly voice recording in **Progress** is your evidence. Compare month 1 with month 4.

## Stage 2 · Bridge — started 2 Dec 2026

In the app: **Learn → Stage 2** (and the pink Stage 2 tile on Today).

1. ✅ **My sentences.** When you hear something useful (from a friend, a song, a series), add it with the English
   meaning, where you heard it, and an optional note. Tick "a Hausa speaker confirmed it" once someone has checked it;
   until then every review shows "not yet checked". 🎙 lets a friend record it, and their voice plays in your reviews.
   New ones join your daily session (up to 5 a day, 2 on lazy days): first as *What does this mean?*, then, once you know
   them, as *How would you say…?*. This becomes your main source of new language from here on.
2. ✅ **Listening routine** (BBC News Hausa, DW Hausa, VOA Hausa, RFI Hausa, or anything else), about 15 minutes:
   gist (two listens, no text) → listen and read → shadow 20–30 s → retell → keep 1–3 sentences.
   Magana gives the steps, a timer per step and a log; the audio stays on the broadcaster's site.
   After the gist step you rate how much you understood — that is the evidence for the can-do check below.
   A session counts as a practice day.
3. ✅ **Can-do check** on the Stage 2 screen: ticked automatically after three listening sessions in a row at
   "the gist" or better, plus your own tick for "I can tell a friend what happened yesterday".
4. ✅ **Reading ladder** (Stage 2 → Reading ladder), seven rungs; you can always look ahead, and every reading counts as a practice day:
   1. *Picture stories, level 1* — 3 stories **inside the app**, offline: Hausa page by page, the English hidden until you've read it aloud,
      "+ Keep a sentence" and 🎙 on every page. Pictures load from the internet (hidden on data saver).
   2. *Picture stories, levels 2–3* — 3 more (a football match, a very tall man, Wangari Maathai).
      These are the only Hausa stories on Storybooks Nigeria (Global Storybooks / African Storybook, CC BY 3.0, volunteer translations —
      a few spelling slips). `node tools\fetch-storybooks.js` re-downloads them into `app/js/data/hausa-stories.js`.
   3. *FSI dialogues, Units 11–30* + six Appendix conversations — a tick list with the page in the FSI book (printed page + 20 = PDF page). 10 to move on.
   4. *More children's books* — African Storybook, StoryWeaver (outside the app; log 10).
   5. *Short news* — BBC / DW Hausa, one headline + first paragraph a day (log 20).
   6. *Shaihu Umar* — Hausa then the English translation (log 15 sessions).
   7. *Magana Jari Ce* — the top; no finish line.

   Originally planned as: African Storybook levels 1–5 → simple news → *Shaihu Umar* with the English beside it → *Magana Jari Ce*.
5. **More FSI:** Units 11–30 have text but no surviving audio. We use them as reading, and you ask a friend to read the best lines.
6. ✅ **More native clips** cut from FSI Units 4–9: 15 more lesson steps now play a native recording
   (*ka zo, ya zo, ta zo, sun zo, ƙarfe, saƙo, yanzu, nawa, za ku, sabo, kyau, 'ya, uwa, uwarta, ciki*) — see [04-audio-sources.md](04-audio-sources.md).
   *Ka zo?* is a question in the lesson and a plain statement on the tape; it's kept, with a note, because the words are the same.
   Four more matches were left out because they couldn't be confirmed (*mata*, *komai*, *taro*, *Ba ka zo ba?*).
   The rest of the gaps are for a friend to record.

## Stage 3 · Independence

- **Weekly conversation:** 20–30 minutes with your friend. Magana gives a topic and 5 starter questions each week.
- **Writing journal:** 3 sentences a day about your day. Get them corrected by your friend — or paste them into a
  free chat with an AI assistant and ask for corrections. That costs nothing and needs no API key.
- **One series, every week**, in the language, with subtitles in the language.

## Stage 4 · Mastery

Books, long podcasts, the news at full speed, and the language at work. Magana tracks what you read and watch
and keeps reviewing the sentences you mined.

## How each new stage gets built

Each stage is a session like ours: you tell me where you are (or send the latest voice recording's transcript and your
progress backup), I write the new units / features as files in `app/`, test them, and you re-upload the changed
files to GitHub (see [02-phone-setup.md](02-phone-setup.md) → "Getting updates"). Your progress on the phone is kept.

## Per language

**Hausa (Phase 1):** Stages 1–2 during months 1–4. Then maintenance (5 min/day + real life) while you do French —
living in Abuja keeps pushing you into Stage 3 naturally.

**French (Phase 2, started 4 Dec 2026):** Stage 1 is Language Transfer, with Magana's French units reviewing the same ground
(see [06-french-course-plan.md](06-french-course-plan.md)) and the French Matrix (Dec 2026). ✅ Stage 2 is built for French too (Dec 2026): My sentences, the listening routine with
RFI *Journal en français facile* (with transcripts), 1jour1actu, TV5Monde and InnerFrench, and a reading ladder that starts
with 14 picture stories read aloud by a native speaker — details in [06-french-course-plan.md](06-french-course-plan.md). Stage 3: West African series (*C'est la vie !*), *Français Authentique*, and the
**DELF B1/B2 exam** at Alliance Française Abuja — a certificate for job applications that never expires.

**Arabic (Phase 3):** Stage 1 starts with the alphabet (1–2 weeks), then Madinah Arabic and Al Jazeera Learning Arabic
(Modern Standard Arabic for reading and work), with Language Transfer Arabic (Egyptian) for speaking patterns.
Stage 2 adds the dialect of the country the work is in (often Gulf). Stage 3: news in Modern Standard Arabic, Gulf podcasts such as *Fnjan*.
