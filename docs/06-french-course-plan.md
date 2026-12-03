# French: how Magana works with Language Transfer

**Language Transfer teaches. Magana makes it stick.**

Language Transfer's *Introduction to French* is the teacher. It is free, uses the same thinking method as the Hausa
lessons, and is very good. Copying it into the app would be pointless (and its words are its own). So Magana does
what LT doesn't:

| LT does | Magana adds |
|---|---|
| Explains each idea, one track at a time | **Units** that cover the same ground, in the same order, with *different* sentences, so you build them yourself again |
| Nothing after the track ends | **Daily reviews** (the same review deck as Hausa): every sentence comes back just before you'd forget it |
| One teacher and one student, neither a native speaker | **Native recordings** on 144 of 328 steps (74 of the 94 New cards), and a phone voice for the rest |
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

## Still to come for French

- The **Matrix** (sentence generator) for French: a verb table like Hausa's.
- **Stage 2** for French: *My sentences*, a listening routine (RFI *Journal en français facile*, which has transcripts),
  and a reading ladder (African Storybook and StoryWeaver have French picture stories).
- More units as you move through LT.
