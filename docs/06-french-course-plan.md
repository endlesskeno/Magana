# French: how Magana works with Language Transfer

**Language Transfer teaches. Magana makes it stick.**

Language Transfer's *Introduction to French* is the teacher. It is free, uses the same thinking method as the Hausa
lessons, and is very good. Copying it into the app would be pointless (and its words are its own). So Magana does
what LT doesn't:

| LT does | Magana adds |
|---|---|
| Explains each idea, one track at a time | **Units** that cover the same ground, in the same order, with *different* sentences, so you build them yourself again |
| Nothing after the track ends | **Daily reviews** (the same review deck as Hausa): every sentence comes back just before you'd forget it |
| One teacher and one student, neither a native speaker | **Native recordings** on 279 of 609 steps (126 of the 171 New cards), and a phone voice for the rest |
| | **Missions**: use it on a real person today |

On the **Today** tab (French), the *Language Transfer* card shows your next track (you'd reached 18). Do the track
first, tap ✓, then do the session.

## The units (written Dec 2026, not yet checked by a native speaker)

| Unit | Covers | LT ground |
|---|---|---|
| 0 Bonjour | greetings, please, thank you, goodbye (not in LT, but needed from day one) | — |
| 1 C'est possible | the English words that are French (-al, -ible, -ent), *c'est*, *ce n'est pas* | the start of LT |
| 2 Pour moi | *pour*, *moi / vous / lui / elle / nous*, *ça*, *c'est à…* | early |
| 3 Je veux | *je veux / vous voulez*, *le* (it), *ne … pas*, *est-ce que*, *pourquoi / parce que*, *je voudrais* | early |
| 4 Parler | -er verbs after *je veux*, *l'acheter*, *faire*, *maintenant* | early–middle |
| 5 Je parle | present tense, *il / elle / on*, *je comprends* | middle |
| 6 J'ai parlé | the past with *j'ai* + -é, *qu'est-ce que*, *je l'ai fait* | middle |
| 7 Je suis | *être*, where / when / from where, feelings | middle |
| 8 Je vais | *aller*, *au / à la*, the near future *je vais faire* | middle |
| Review 1 | no new words | |
| 9 Je peux | *je peux / vous pouvez*, *m'aider*, *vous pouvez répéter… plus lentement ?* | middle |
| 10 Il y a | *il y a / il n'y a pas de*, *de l'eau*, numbers 2–10, 20, 100, 1000, prices in naira | middle |
| 11 Je l'ai vu | the past forms that don't end in -é: *vu, pris, dit, eu*; *ça veut dire*; *je ne sais pas* | middle |
| 12 Je suis allé | the past with *être*: *allé, arrivé, venu, parti, resté, rentré* | middle–late |
| 13 Tu | *tu* for friends: *tu es, tu as, tu veux, tu peux, tu vas*, *toi*, *te*, *quoi* | middle–late |
| 14 Je lui ai dit | *me, le, la, lui, les* before the verb, *donnez-moi*, *dites-moi* | late |
| 15 Je dois | *je dois, vous devez, il faut*, *ne … rien / jamais / plus* | late |
| 16 Quelle heure ? | the time, *à quelle heure ?*, *ce matin / ce soir*, the days, *la semaine prochaine* | — (everyday need) |
| Review 2 | no new words | |

LT's website doesn't publish what each track covers, so the units follow its order, not its track numbers.
When you are past track ~40, tell me which tracks you've done and the next units get written to match.

**Vous first, tu later**, as in LT: *vous* is never wrong. Spoken forms (*c'est pas*, *vous êtes où ?*) are
taught next to the careful ones, because that is what you'll hear.

## Audio

French has far more free recordings than Hausa, so the sentences were partly chosen **to match real recordings**:

- **Tatoeba** (tatoeba.org): 7,785 French sentences recorded by native speakers under an open licence
  (CC BY-SA 4.0 or CC BY-NC 4.0; Magana is free and non-commercial). A lesson line gets one only when the
  recorded sentence is exactly the same text. `node tools\fetch-french-audio.js --suggest` lists the recorded
  sentences that use only words you've met, unit by unit; many listening cards come from that list.
  Recordings without a licence (about 2,000) are not used.
- **Lingua Libre** (on Wikimedia Commons, CC BY-SA 4.0): single words and short phrases, for the New cards.
- **Phone voice**: any line still without a recording is read by the phone's own French voice, marked
  *phone voice · not a native speaker*. It can be turned off in Settings. A friend's recording (Progress → Record a friend)
  replaces it.

Credits for every file: `app/audio/fr/CREDITS.json`. The app shows the speaker and licence under each recording.

## The Matrix (Learn → The Matrix)

The same conversation generator as Hausa, built for French (`app/js/data/french-matrix.js`, Dec 2026):

- **Who × when**: *je, tu, vous, il, elle, on* × six boxes that follow LT's road: **now** (je parle), **past**
  (j'ai parlé / je suis allé), and the four helpers that take a whole verb after them: **going to** (je vais
  parler), **want** (je veux), **can** (je peux), **must** (je dois).
- **21 verbs**, each with its forms written out by hand (je viens / vous venez; j'ai mangé but je suis allé), plus
  places, things and times. Grow a sentence with a place, a time, *ne … pas*, and questions with *est-ce que*
  (*Où est-ce que…, Qu'est-ce que…, Quand est-ce que…*).
- **About 14,000 sentences**, and each one unlocks only when you've met all its words. Unlike Hausa, the app looks that
  up in the lessons itself, so new units unlock more without anyone editing the table. `node tools\check-matrix.js fr` checks
  every sentence (`--samples` shows one of each pattern).
- **Agreement**: *je* follows Settings (*je suis allé / allée*, *fatigué / fatiguée*). In *Talk about you* the questions
  are asked with *vous* and agree with you too (*Vous êtes arrivée ?*). In drills, *tu / vous* sentences that need agreement
  use the man's form and say "to a man". *On* (we) is left out of those, since it would need the plural.
- A French speaker can check one example of each of the 332 patterns (*Check with a French speaker*); anything
  marked "not natural" stops being made.

To make the women's forms possible, Unit 7 gained one teach card (*fatiguée, prête, sûre, contente*) and Unit 12's
teach card now also lists *restée, rentrée*.

## Stage 2 · Bridge (Learn → Stage 2, and the pink tile on Today) — Dec 2026

The same four tools as Hausa ([03-roadmap-advanced.md](03-roadmap-advanced.md)), with their own French data: sentences,
listening log, reading log and can-do ticks are kept per language, so French and Hausa never count each other's.

1. **My sentences**: keep what you hear (from a colleague, RFI, a song) with its meaning; it joins your daily reviews.
2. **Listening routine**, about 15 minutes, the same five steps (gist → listen and read → shadow → retell → keep 1–3
   sentences). Sources: **RFI *Journal en français facile*** (10 minutes of slow news, full transcript — start here),
   **1jour1actu** (news for children), **TV5Monde Apprendre le français** (short videos by level, with text),
   **InnerFrench** (slow podcast, free transcripts), RFI at normal speed (for later), or anything else.
3. **Can-do check**: three sessions in a row at "the gist" or better, plus "I can tell a friend what happened yesterday" in French.
4. **Reading ladder**, seven rungs:
   1. *Picture stories, level 1* — 6 stories **inside the app** (animals, a lost cat, cooking, fire…)
   2. *Picture stories, levels 2–3* — 5 more (a football star, a banana seller, a very tall man…)
   3. *Picture stories, levels 3–4* — 3 more (Anansi and Wisdom, Chicken and Millipede, What Vusi's sister said)
   4. *More picture books* — Storybooks Nigeria (40 French stories), African Storybook, StoryWeaver (outside the app; log 10)
   5. *Easy news* — 1jour1actu or an RFI facile transcript (log 20)
   6. *Le Petit Prince* (log 15 sessions)
   7. *West African novels* — *L'Enfant noir* (Camara Laye), *Une si longue lettre* (Mariama Bâ); no finish line.

   The 14 in-app stories come from Storybooks Nigeria (Global Storybooks / African Storybook): French translations by
   volunteers, and **every page has a recording by a native speaker** (Monique Bournot-Trites), copied into
   `app/audio/fr/stories/` (127 pages, 12 MB). Opening a story online (data saver off) saves its recordings on the phone,
about 1 MB a story, so it plays offline after that. Licences differ per story — CC BY 3.0, CC BY 4.0 or
   CC BY-NC 3.0 (fine: Magana is free and non-commercial) — and each story's cover shows its own.
   `node tools\fetch-storybooks.js fr` re-downloads them into `app/js/data/french-stories.js`.

## Still to come for French

- More units as you move through LT.
