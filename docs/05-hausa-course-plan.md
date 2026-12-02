# The Hausa course: what exists, what comes next

Units 0–3 are the **start**, not the whole course. The plan below takes you to a solid everyday
level (about A2: shopping, directions, talking about yesterday and tomorrow, family, numbers and money),
then hands over to real-world material (Stage 2 in [03-roadmap-advanced.md](03-roadmap-advanced.md)).

## How every lesson works: "meet it first"

1. **Idea** — a short explanation in English (like Language Transfer's teacher).
2. **New card** — you *see and hear* the new Hausa word or phrase, say it out loud twice, *then* see the meaning.
3. **How would you say…?** — you build sentences **only from pieces you have already met**.
   That is where the thinking happens: combining known pieces into new sentences.
4. **Review** — sentences come back on a spaced schedule; missions use them on real people.

**The rule is enforced by a checker**, for Hausa now and French/Arabic later:

```powershell
node tools\check-lessons.js
```

It fails if any "How would you say…?" asks for a word that no New card has introduced. Nothing gets published until it passes.

## Built (Phase 1 — all of it)

| Unit | Title | You can… | Native audio |
|---|---|---|---|
| 0 | Gaisuwa — Greetings | greet morning to evening, ask after work/family/tiredness, thank, say goodbye, names | most items |
| 1 | Ina zuwa — the little words | say what anyone is doing *now*, with any verb; want, learn, understand | few (see below) |
| 2 | Barka! — small talk | time-of-day greetings, news, weather, "not bad", "safe journey" | every item |
| 3 | Ina ne? — getting around | where is it, far/near, now or later, don't… | every item |
| 4 | Na zo — it happened | the past with na / ka / kin / ya / ta / mun / kun / sun; came, went, ate, finished, yesterday, not yet; *Ban gane ba*, *Don Allah, ka maimaita*, *Ya isa* | jiya, tukuna, ya tafi + two real FSI sentences |
| 5 | Zan zo — it will happen | the future with zan / za ka / za ki / zai / za ta / za mu / za ku / za su; plans, *jibi*, *mako mai zuwa*, *yaushe?*, *in sha Allahu* | zan zo, za ka zo, za ta zo, za mu zo tare + five real FSI sentences (Unit 8) |
| 6 | Ba … ba — saying no | the past and future "sandwich" (*ban zo ba*, *ba zan zo ba*), the present (*ba na / ba ka / ba kya / ba ya / ba ta / ba ma / ba sa*), *babu*, *ba haka ba* | four real FSI sentences (Unit 9): ba za mu je ba, me ya sa…?, hakanan kawai, ba za su je ba su ma |
| 7 | Nawa ne? — numbers and money | 1–1000 (the tens come from Arabic), naira amounts, *nawa ne wannan?*, *ya yi tsada*, *ka rage min kaɗan*, *ina da / ba ni da kuɗi*, *kana da canji?*, *lissafin, don Allah* | every number (25 Lingua Libre recordings, Goethe-Institut Cameroon) + "the bill, please" |
| 8 | A kasuwa — at the market | food words, *akwai…?*, *ba ni … guda …*, kilo and half, *yana da kyau*, *ka ƙara min kaɗan*, *ga kuɗin*, and a full shop conversation | 11 food words (kifi, naman sa, kwai, wake, kosai, doya, rogo, dankali, ayaba, kayan lambu, ruwan lemo) |
| R1 | Maimaitawa — Review 1 | no new words: 12 "What does this mean?" listening cards, one verb in all six forms, mixed sentences, a visit to a friend | all 12 listening cards are real recordings |
| 9 | Hagu, dama — getting around Abuja | left/right, *ka juya*, *kai tsaye*, *ka tsaya nan*, *zan sauka nan*, *a hankali*, places (asibiti, banki, tasha, ofis, masallaci, coci, makaranta), *nawa ne zuwa…?*, *mu je*, *gaban / bayan / kusa da*, *ina nan zuwa*, a full keke ride | hannun hagu, hannun dama, ofis + listening cards |
| 10 | Iyali — family and people | uba, uwa, ɗan'uwa, 'yar'uwa, miji, mata, ɗa, 'ya, aboki/abokiya; the endings *-na / -nka / -nki / -nsa / -nta / -nmu / -nsu* (and *-ta / -r-* on feminine words); *wannan … ne / ce*; *ka yi aure?*; *shekarunka nawa?*; *a gaida gida* → *za su ji* | inna, saurayi, budurwa, malami, dalibi, goggo (Hausa Wikipedia volunteers, CC0 / CC BY-SA) + 4 listening cards |
| 11 | Abinci — food | *ina jin yunwa / ƙishirwa*, *na ƙoshi*; tuwo, miya and the "of" ending (*tuwon masara*, *miyar kuka*); tsire, awara, masa, fura da nono, kunu, fruit; *yana da daɗi*; yaji, gishiri; *ka kawo min*; *mai shayi*; *abincin safe / rana / dare*; *Bismillah*; a full meal at a buka | ƙoshi, masara, kuka, kubewa, kaza, awara, gero, lemu, mangwaro, tattasai, shinkafa, fruit juice + 4 listening cards |
| 12 | Yaya yake? — describing | *yana da zafi / sanyi / girma / tsawo*, *akwai zafi yau*, *ya yi zafi*, *ba shi / ba ta da…*, "the" with -n/-r (*abincin*, *miyar*), *yaya yake?*; babba, ƙarami, sabo, tsoho (+ feminine) before a noun (*sabuwar mota*) or after (*… sabuwa ce*); fari, baƙi, ja; *ya fi kyau / arha*; *da sauri*; plurals (*sababbin dalibai*); buying a gown | baƙin biro, jan biro, sababbin dalibai, sauri, taushi (Captain1044, CC BY-SA) + 4 listening cards |
| R2 | Maimaitawa — Review 2 | no new words: 12 listening cards from Units 9–12, the endings on every word (*motata*, *rigarta*, *kasuwarmu*), new places and people in old tenses, describing + food, on the road, a visit to a friend's family | all 12 listening cards are real recordings |
| 13 | Ƙarfe nawa? — time and routine | *ƙarfe nawa?*, *ƙarfe huɗu da rabi*, *… da minti goma*, *saura minti goma …*, *awa*, *da safe / rana / yamma / dare*, *ƙarfe bakwai na safe*; all seven days, *ranar Lahadi*; months (*watan Janairu*); the "usually" words *nakan / kakan / yakan / takan / mukan / sukan*; *kullum*; *ƙarfe nawa kake tashi?*; *da wuri*, *na makara*, *yi haƙuri*, *ka jira ni* | five days, da dare, Janairu, Disamba (Goethe-Institut Cameroon) + minti, awa, lokacin tashi, da wuri, jira (Hausa Wikipedia volunteers) + 4 listening cards |
| 14 | Wane ne? — questions | *wane ne? / wace ce?*, *wane / wace* + noun, *mene ne wannan?*; the question forms *nake / kake / kike / yake / take / muke / suke* and *kika / muka / kuka / suka*; *daga ina kake?* → *daga Abuja nake*; *don me?*; *da me ka zo?*; *guda nawa?*, *… nawa kake da su?*; *wanne / wacce kake so?*; *shin*, *da gaskiya?*, *gaskiya ne*; *yaya ake cewa … da Hausa?*; meeting someone new | wane ne (Goethe-Institut Cameroon), gaskiya (Captain1044) + 4 listening cards (3 real FSI questions) |
| 15 | Jiki — health and feelings | *yaya jiki? → da sauƙi, Alhamdu lillahi*; *ba ni da lafiya*; body parts with the endings (*kaina / cikina / ƙafata yana / tana ciwo*), *ina da ciwon kai*; *zazzaɓi*, *tari*, *mura*; *likita*, *magani*, the *kemis*, *maganin ciwon kai*, *sau uku a rana*; feelings in the stomach (*farin ciki / baƙin ciki*), *na gaji*, *ina jin barci / sanyi*, *na ji daɗi*; *me ya same ka?*, *Allah ya ba ka lafiya* | zazzaɓi, wuyansa zafi (Goethe-Institut Cameroon), kai (HausaDictionary), kunne (Bajoga2021), kafaɗa (Abubakr1111) — all CC BY-SA + 4 listening cards |
| 16 | Waya — phone and messages | *waya / wayata*, *kira* (*ka kira ni*, *zan kira ka an jima*, *zan sake kira*), *Hello? Da wa nake magana? — Ni ne …*, *kana jina? / ina jin ka / ba na jin ka sosai*, *babu network*, *ina sauraro*, *ina cikin taro / mota*, *lamba* + *sifili* (*mene ne lambarka?*), *kuskure ne*, *saƙo* + *turo min / maka / miki*, *a WhatsApp*, *katin naira …*, *ba ta da caji*, *ka yi min bayani*, *mu yi magana gobe*; the proverb *Magana jari ce* | kira, sauraro, kuskure (Captain1044), sifili (Goethe-Institut Cameroon), bayani (Gwanki, CC0), magana jari ce (Anasskoko) + 4 listening cards |
| R3 | Maimaitawa — Review 3 | no new words: 12 listening cards from Units 13–16, the endings on the newest words (*kansa*, *wayarta*, *lambarsa*), time + questions, health + phone + time, then a rehearsal for the 5-minute conversation (a line from every part of the course, plus the rescue lines) | all 12 listening cards are real recordings |

**"What does this mean?" cards** (since Review 1): real Hausa first — you say the meaning, then check. They train listening, the skill you need when people talk back. Later units will use them too.

## The Phase 1 finish line

After Review 3 the Today screen says **Phase 1 complete**. The last mission is the check: a **5-minute conversation** with a Hausa speaker,
recorded on your phone (ask first). Keep the recording — at the end of Phase 2 you record another and compare.

Roughly one unit every 1–2 weeks at 15 minutes a day — Phase 1 fits in about 4 months.

## The Matrix (conversation generator)

Learn tab → **The Matrix** (or "play the Matrix" on Today). Inspired by "matrix" / conversation-generator teaching:
a handful of pieces — who × when × a verb — make thousands of sentences, and each one can be **grown**:
*Zai je* → *Zai je kasuwa* → *Zai je kasuwa gobe* → *Ba zai je kasuwa gobe ba* → *Zai je kasuwa gobe?* → *Ina zai je?*

- **The grid** shows the little words (Ina / Na / Zan / Nakan…) for every person and tense. Tap a box to practise only that one;
  pick a verb and the kinds (statements, "not", questions) — or let it surprise you.
- **Drill:** an English sentence, a pause, you say it out loud, then the Hausa appears with its parts coloured
  (who + when · verb · what/where · time). Then *Grow it*, *Change who*, *Change when* or *Change verb*.
- **Talk about you:** someone asks *you* a question in Hausa (as a man or woman — Settings). You answer about your own life,
  then see a model answer (yes and no, or an example place / food / time).
- Saying 5 or more sentences counts as a practice day.

**How it avoids practising mistakes** (the danger with generators: drilling a sentence nobody would say, until it sticks):
1. *No free gluing.* Every verb's forms are written out by hand in `app/js/data/hausa-matrix.js` — ina **zuwa** but na **je**,
   ina **cin** abinci but na **ci**, *Me kake ci?* not *cin*, *Na gaji* = "I'm tired" — with the tenses, question words and
   words each verb may take. Pairings that sound odd (sleeping "the day after tomorrow") are simply not listed.
2. *Only what you've met.* Each piece names the lesson step that introduces it; the Matrix only uses pieces you've passed.
   `node tools\check-matrix.js` builds all 11,724 possible sentences and checks every word against the course.
   (`--samples` prints one example per pattern; `--all` prints everything.)
3. *Always the right answer.* You try first, then always hear/see the correct sentence — never just your own guess.
4. *A speaker check.* Matrix → **Check with a Hausa speaker** shows one example of each of the 202 patterns
   (verb × tense × kind). ✓ marks it checked (shown on every sentence of that pattern); ⚑ **switches the pattern off**
   until the table is fixed, and the speaker's correction goes to Progress → Flagged. 🎙 records the example in their voice,
   which then plays whenever that exact sentence comes up.

Status: written by Claude from the course's own forms; **not yet checked by a native speaker** — that's what step 4 is for.

## After Review 3 (Stage 2)

Started 2 Dec 2026 — details in [03-roadmap-advanced.md](03-roadmap-advanced.md).

- ✅ **My sentences** — add phrases you hear from friends and series into your review deck, with your friend's voice.
- ✅ **Listening routine** for BBC / DW / VOA / RFI Hausa clips: gist → listen and read → shadow → retell → keep 1–3 sentences.
- ✅ **Reading ladder** — 6 picture stories inside the app → FSI Units 11–30 (text only, as reading) → African Storybook / StoryWeaver → short news → *Shaihu Umar* → *Magana Jari Ce*.

## Native audio: what we have and how gaps get filled

Sources used so far (all free): FSI Hausa Basic Course (1963, US government), Lingua Libre /
Goethe-Institut Cameroon recordings, and single words from Hausa Wikipedia / Wiktionary volunteers on
Wikimedia Commons (CC BY-SA 4.0 or CC0). Right now **326 of 984** lesson steps have a native recording (2 Dec 2026).
`node tools\audio-gaps.js` lists every step without one, unit by unit (`--words` for the texts).

**What's missing, and why (searched 2 Dec 2026):**

- **New cards: 188 of 367 have a recording.** Every Hausa audio file on Wikimedia Commons (~3,000, in the
  categories Hausa pronunciation, Hausa word, Hausa audio, Hausa Words by NCPUG, Lingua Libre pronunciation-hau)
  was matched against the cards. The rest are mostly the little grammar words (*ina, kana, zan, ban … ba*),
  which nobody records on their own, and a few homographs whose only recording is for the other meaning
  (*tana* = earthworm, *makara* = bier, *wuya* = difficulty) — those were left out rather than teach the wrong tune.
  Four more were cut off mid-word (*girma, taro, fari, keke*) and both recordings of *Hausa* are mostly hiss; those were left out too.
- **Built sentences: 138 of 617 have one** (FSI clips and listening cards). They are new combinations by design, so no free recording of them exists.
  **Tatoeba** has no Hausa sentences with audio; **Mozilla Common Voice** forbids re-sharing; **Forvo** needs an API key.
  FSI Units 1–10 have now all been matched against the lessons (2 Dec 2026): every exact match that could be confirmed is in (see `docs/04-audio-sources.md`).
  Only Unit 7 past its first three words, and the Peace Corps lessons (English narrator mixed in), are left unmatched.

Two honest ways to fill the rest:
1. **Record a friend (built, Dec 2026).** Progress → *Record a friend* → type their name → *Start a recording session*.
   Hand them the phone: each screen shows one line (Hausa big, English small). Tap ●, they say it, tap ■, listen back,
   then *Keep it*, *Record again* or *Skip*. It starts with the unit you're on, then the rest of the course
   (642 lines are waiting). If a line isn't natural Hausa, they tap ⚑ and type what they'd say — it shows in the
   Progress tab under "Flagged". Kept recordings play in your lessons wherever there's no native recording,
   marked 🎙 with their name, and work offline. One recording covers every step with the same words.
   During a lesson, cards without a native recording also have a 🎙 *Record a friend* button for that one line.
   The recordings live only on this phone (IndexedDB): **Settings → Back up friends' recordings** saves them to a file;
   *Restore* reads the file back.
2. **Contribute to Lingua Libre.** Your friend could record a word list on lingualibre.org; it becomes
   free for everyone, and we can pull it into Magana.
