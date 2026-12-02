/* The Matrix — Magana's conversation generator for Hausa.
   Inspired by matrix / "conversation generator" methods: a few verbs × who × when, grown outward
   with a place, a thing, a time, "not" and questions — so a small set of pieces makes hundreds of sentences.

   SAFETY RULES (so practice never drills mistakes):
   1. Nothing is glued together freely. Every verb below lists, by hand, the exact Hausa form it takes in each
      tense (ina ZUWA but na JE; ina CIN abinci but na CI abinci) and which tenses and words it may be used with.
      Pairings that would be unnatural are simply not listed.
   2. needs: the course step that introduces each piece. The app only uses pieces you have already met,
      and `node tools/check-matrix.js` checks every possible sentence against the course.
   3. A Hausa speaker can check one example of every pattern (Learn → Matrix → Check with a speaker).
      Any pattern they mark "not natural" stops being generated until the table is fixed.
   STATUS: written by Claude from the course's own forms — NOT yet checked by a native speaker. */
window.MATRIX = window.MATRIX || {};
window.MATRIX.ha = (() => {
  // ---- who ----
  const PERSONS = [
    { id: 'i', en: 'I', be: "I'm", beNot: "I'm not", beQ: 'am I', aux: 'do' },
    { id: 'km', en: 'you', hint: 'to a man', be: "you're", beNot: "you aren't", beQ: 'are you', aux: 'do' },
    { id: 'kf', en: 'you', hint: 'to a woman', be: "you're", beNot: "you aren't", beQ: 'are you', aux: 'do' },
    { id: 'he', en: 'he', be: "he's", beNot: "he isn't", beQ: 'is he', aux: 'does', third: true },
    { id: 'she', en: 'she', be: "she's", beNot: "she isn't", beQ: 'is she', aux: 'does', third: true },
    { id: 'we', en: 'we', be: "we're", beNot: "we aren't", beQ: 'are we', aux: 'do' },
    { id: 'pl', en: 'you', hint: 'to several people', be: "you're", beNot: "you aren't", beQ: 'are you', aux: 'do' },
    { id: 'they', en: 'they', be: "they're", beNot: "they aren't", beQ: 'are they', aux: 'do' },
  ];
  // ---- when: the little word in front of the verb carries the person AND the tense ----
  // [form, course step that introduces it]. A missing person = not taught yet, so never generated.
  const LW = {
    cont: { i: ['Ina', 'u1-m01'], km: ['Kana', 'u1-m02'], kf: ['Kina', 'u1-m03'], he: ['Yana', 'u1-m04'], she: ['Tana', 'u1-m05'], we: ['Muna', 'u1-m06'], pl: ['Kuna', 'u1-m07'], they: ['Suna', 'u1-m08'] },
    past: { i: ['Na', 'u4-m01'], km: ['Ka', 'u4-m03'], kf: ['Kin', 'u4-m04'], he: ['Ya', 'u4-m05'], she: ['Ta', 'u4-m06'], we: ['Mun', 'u4-m07'], pl: ['Kun', 'u4-m08'], they: ['Sun', 'u4-m09'] },
    fut: { i: ['Zan', 'u5-m01'], km: ['Za ka', 'u5-m02'], kf: ['Za ki', 'u5-m03'], he: ['Zai', 'u5-m04'], she: ['Za ta', 'u5-m05'], we: ['Za mu', 'u5-m06'], pl: ['Za ku', 'u5-m07'], they: ['Za su', 'u5-m08'] },
    hab: { i: ['Nakan', 'u13-m15'], km: ['Kakan', 'u13-m15'], kf: ['Kikan', 'u13-m15'], he: ['Yakan', 'u13-m15'], she: ['Takan', 'u13-m15'], we: ['Mukan', 'u13-m15'], they: ['Sukan', 'u13-m15'] },
    // "not": now → ba na …; past → ban … ba; future → ba zan … ba
    contNeg: { i: ['Ba na', 'u6-m13'], km: ['Ba ka', 'u6-m15'], kf: ['Ba kya', 'u6-m16'], he: ['Ba ya', 'u6-m17'], she: ['Ba ta', 'u6-m17'], we: ['Ba ma', 'u6-m18'], they: ['Ba sa', 'u6-m19'] },
    pastNeg: { i: ['Ban', 'u6-m01'], km: ['Ba ka', 'u6-m04'], he: ['Bai', 'u6-m02'], she: ['Ba ta', 'u6-m03'], we: ['Ba mu', 'u6-m05'], they: ['Ba su', 'u6-m06'] },
    futNeg: { i: ['Ba zan', 'u6-m07'], km: ['Ba za ka', 'u6-m07'], kf: ['Ba za ki', 'u6-m07'], he: ['Ba zai', 'u6-m07'], she: ['Ba za ta', 'u6-m07'], we: ['Ba za mu', 'u6-m08'], pl: ['Ba za ku', 'u6-m10'], they: ['Ba za su', 'u6-m12'] },
    // after a question word (Unit 14): ina → nake …, kin → kika …
    contRel: { km: ['kake', 'u14-05'], kf: ['kike', 'u14-05'], he: ['yake', 'u14-05'], she: ['take', 'u14-05'], we: ['muke', 'u14-05'], they: ['suke', 'u14-05'] },
    pastRel: { km: ['ka', 'u14-10'], kf: ['kika', 'u14-10'], he: ['ya', 'u14-10'], she: ['ta', 'u14-10'], we: ['muka', 'u14-10'], pl: ['kuka', 'u14-10'], they: ['suka', 'u14-10'] },
  };
  const ASPECTS = [
    { id: 'cont', label: 'Now', en: 'now / -ing' },
    { id: 'past', label: 'Past', en: 'did / has done' },
    { id: 'fut', label: 'Future', en: 'will' },
    { id: 'hab', label: 'Usually', en: 'usually' },
  ];
  // ---- words that fill the verb's slot ----
  const W = (ha, en, needs) => ({ ha, en, needs });
  const OBJ = {
    place: [W('kasuwa', 'to the market', 'u1-m09'), W('gida', 'home', 'u0-m16'), W('aiki', 'to work', 'u0-m13'),
      W('asibiti', 'to the hospital', 'u9-m08'), W('banki', 'to the bank', 'u9-m09'), W('makaranta', 'to school', 'u9-m14'),
      W('ofis', 'to the office', 'u9-m11'), W('masallaci', 'to the mosque', 'u9-m12'), W('coci', 'to church', 'u9-m13'),
      W('Abuja', 'to Abuja', 'u14-07')],
    comeTo: [W('gida', 'home', 'u0-m16'), W('kasuwa', 'to the market', 'u1-m09'), W('ofis', 'to the office', 'u9-m11'), W('Abuja', 'to Abuja', 'u14-07')],
    home: [W('gida', 'home', 'u0-m16')],
    food: [W('abinci', '', 'u1-m15'), W('tuwo', 'tuwo', 'u11-m04'), W('shinkafa', 'rice', 'u8-m14'), W('kifi', 'fish', 'u8-m01'),
      W('kosai', 'kosai', 'u8-m05'), W('naman sa', 'beef', 'u8-m02'), W('kwai', 'eggs', 'u8-m03'), W('awara', 'awara', 'u11-m11'), W('tsire', 'tsire', 'u11-m10')],
    drink: [W('ruwa', 'water', 'u1-m13'), W('shayi', 'tea', 'u1-m18'), W('kunu', 'kunu', 'u11-m16')],
    want: [W('shayi', 'tea', 'u1-m18'), W('ruwa', 'water', 'u1-m13'), W('abinci', 'food', 'u1-m15'), W('tuwo', 'tuwo', 'u11-m04'),
      W('kosai', 'kosai', 'u8-m05'), W('mota', 'a car', 'u12-m09'), W('keke', 'a keke', 'u14-m03')],
    hausa: [W('Hausa', 'Hausa', 'u1-m20')],
    who: [W('Musa', 'Musa', 'u10-27'), W('Amina', 'Amina', 'u10-27')],
    work: [W('aiki', 'work', 'u0-m13')],
  };
  const TIME = {
    cont: [W('yanzu', 'now', 'u3-m08'), W('yau', 'today', 'u2-m11')],
    past: [W('jiya', 'yesterday', 'u4-m17'), W('yau', 'today', 'u2-m11')],
    fut: [W('gobe', 'tomorrow', 'u0-m30'), W('jibi', 'the day after tomorrow', 'u5-m11'), W('yau', 'today', 'u2-m11')],
    hab: [W('da safe', 'in the morning', 'u13-08'), W('da dare', 'at night', 'u13-m06'), W('ranar Lahadi', 'on Sundays', 'u13-11')],
  };
  // ---- the verbs: every form written out by hand ----
  // cont: the -ing form used after ina/kana… (and ba na…); verb: the form after na/zan/nakan/ban…ba.
  // yi: true → the plain form is "yi X" (na yi aiki) while the -ing form is just X (ina aiki).
  // state: 'adj' → na gaji = "I'm tired" (English present); 'verb' → na gane = "I understand".
  // asp: the tenses it may be used in. q: which question words suit it. noTime: never add yau / gobe… (sounds odd).
  const V = [
    { id: 'je', needs: 'u4-m11', cont: 'zuwa', contNeeds: 'u0-m23', verb: 'je', obj: 'place', objReq: true,
      en: { base: 'go', s: 'goes', ing: 'going', past: 'went' }, asp: ['cont', 'past', 'fut', 'hab'], q: ['where', 'when'] },
    { id: 'zo', needs: 'u4-m02', cont: 'zuwa', contNeeds: 'u0-m23', verb: 'zo', obj: 'comeTo',
      en: { base: 'come', s: 'comes', ing: 'coming', past: 'came' }, asp: ['cont', 'past', 'fut', 'hab'], q: ['when'] },
    { id: 'dawo', needs: 'u4-m12', cont: 'dawowa', contNeeds: 'u4-m13', verb: 'dawo', obj: 'home',
      en: { base: 'come back', s: 'comes back', ing: 'coming back', past: 'came back' }, asp: ['cont', 'past', 'fut'], q: ['when'] },
    { id: 'tafi', needs: 'u4-m10', verb: 'tafi',
      en: { base: 'leave', s: 'leaves', ing: 'leaving', past: 'left' }, asp: ['past', 'fut'], q: ['when'] },
    { id: 'ci', needs: 'u4-m14', cont: 'cin', contNeeds: 'u1-m16', verb: 'ci', bare: 'ci', obj: 'food', objReq: true,
      en: { base: 'eat', s: 'eats', ing: 'eating', past: 'ate' }, asp: ['cont', 'past', 'fut', 'hab'], q: ['what'] },
    { id: 'sha', needs: 'u4-m15', cont: 'shan', contNeeds: 'u1-m14', verb: 'sha', bare: 'sha', obj: 'drink', objReq: true,
      en: { base: 'drink', s: 'drinks', ing: 'drinking', past: 'drank' }, asp: ['cont', 'past', 'fut', 'hab'], q: ['what'] },
    { id: 'so', needs: 'u1-m17', cont: 'son', contNeeds: 'u1-m17', bare: 'so', bareNeeds: 'u14-20', obj: 'want', objReq: true, stative: true,
      en: { base: 'want', s: 'wants', ing: 'wanting', past: 'wanted' }, asp: ['cont'], q: ['what'] },
    { id: 'jin', needs: 'u1-m21', cont: 'jin', contNeeds: 'u1-m21', obj: 'hausa', objReq: true, stative: true, noTime: true,
      en: { base: 'understand', s: 'understands', ing: 'understanding', past: 'understood' }, asp: ['cont'], q: [] },
    { id: 'koyo', needs: 'u1-m19', cont: 'koyon', contNeeds: 'u1-m19', obj: 'hausa', objReq: true,
      en: { base: 'learn', s: 'learns', ing: 'learning', past: 'learned' }, asp: ['cont'], q: [] },
    { id: 'aiki', needs: 'u0-m13', cont: 'aiki', contNeeds: 'u1-m01', verb: 'aiki', yi: true, yiNeeds: 'u5-m10',
      en: { base: 'work', s: 'works', ing: 'working', past: 'worked' }, asp: ['cont', 'past', 'fut', 'hab'], q: ['when'] },
    { id: 'karatu', needs: 'u1-m10', cont: 'karatu', contNeeds: 'u1-m10', verb: 'karatu', yi: true, yiNeeds: 'u5-m10',
      en: { base: 'study', s: 'studies', ing: 'studying', past: 'studied' }, asp: ['cont', 'past', 'fut', 'hab'], q: ['when'] },
    { id: 'barci', needs: 'u1-m11', cont: 'barci', contNeeds: 'u1-m11', verb: 'barci', yi: true, yiNeeds: 'u5-m10', noTime: true,
      en: { base: 'sleep', s: 'sleeps', ing: 'sleeping', past: 'slept' }, asp: ['cont', 'past', 'fut'], q: [] },
    { id: 'wasa', needs: 'u1-m12', cont: 'wasa', contNeeds: 'u1-m12', verb: 'wasa', yi: true, yiNeeds: 'u5-m10',
      en: { base: 'play', s: 'plays', ing: 'playing', past: 'played' }, asp: ['cont', 'past', 'fut', 'hab'], q: [] },
    { id: 'wanka', needs: 'u13-m17', cont: 'wanka', contNeeds: 'u13-m17', verb: 'wanka', yi: true, yiNeeds: 'u13-m17',
      en: { base: 'have a bath', s: 'has a bath', ing: 'having a bath', past: 'had a bath' }, asp: ['cont', 'past', 'fut', 'hab'], q: ['when'] },
    { id: 'gama', needs: 'u4-m16', verb: 'gama', obj: 'work',
      en: { base: 'finish', s: 'finishes', ing: 'finishing', past: 'finished' }, asp: ['past', 'fut'], q: ['when'] },
    { id: 'tashi', needs: 'u13-m15', verb: 'tashi',
      en: { base: 'get up', s: 'gets up', ing: 'getting up', past: 'got up' }, asp: ['past', 'fut', 'hab'], q: ['when'] },
    { id: 'kwanta', needs: 'u13-m18', verb: 'kwanta',
      en: { base: 'go to bed', s: 'goes to bed', ing: 'going to bed', past: 'went to bed' }, asp: ['past', 'fut', 'hab'], q: ['when'] },
    { id: 'kira', needs: 'u16-m02', verb: 'kira', obj: 'who', objReq: true,
      en: { base: 'call', s: 'calls', ing: 'calling', past: 'called' }, asp: ['past', 'fut'], q: ['when'] },
    { id: 'jira', needs: 'u13-m22', verb: 'jira', obj: 'who', objReq: true,
      en: { base: 'wait for', s: 'waits for', ing: 'waiting for', past: 'waited for' }, asp: ['past', 'fut'], q: [] },
    { id: 'makara', needs: 'u13-m21', verb: 'makara', state: 'adj',
      en: { adj: 'late', base: 'be late' }, asp: ['past', 'fut'], q: [] },
    { id: 'gaji', needs: 'u15-m20', verb: 'gaji', state: 'adj',
      en: { adj: 'tired', base: 'be tired' }, asp: ['past'], q: [] },
    { id: 'koshi', needs: 'u11-m03', verb: 'ƙoshi', state: 'adj',
      en: { adj: 'full', base: 'be full' }, asp: ['past'], q: [] },
    { id: 'gane', needs: 'u4-m19', verb: 'gane', state: 'verb',
      en: { base: 'understand', s: 'understands' }, asp: ['past'], q: [] },
  ];
  const QWORD = { where: ['Ina', 'u0-m05'], what: ['Me', 'u1-m23'], when: ['Yaushe', 'u5-m14'] };

  // ---- building one sentence ----
  // spec: { verb, person, aspect, mode: 'pos'|'neg'|'yn'|'where'|'what'|'when', obj?: index, time?: index }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const NEG = { cont: 'contNeg', past: 'pastNeg', fut: 'futNeg' };
  function verbPart(v, aspect) {
    if (aspect === 'cont') return { ha: v.cont, needs: [v.contNeeds] };
    if (v.yi) return { ha: 'yi ' + v.verb, needs: [v.yiNeeds, v.needs] };
    return { ha: v.verb, needs: [v.needs] };
  }
  // all the specs a verb allows (before checking what the learner has met)
  function modesFor(v, aspect, person) {
    const out = [];
    if (LW[aspect][person]) out.push('pos');
    if (NEG[aspect] && LW[NEG[aspect]][person]) out.push('neg');
    if (LW[aspect][person] && person !== 'i') out.push('yn');
    if (person !== 'i') {
      if (v.q.includes('where') && aspect !== 'hab' && (aspect === 'cont' ? LW.contRel[person] : aspect === 'past' ? LW.pastRel[person] : LW.fut[person])) out.push('where');
      if (v.q.includes('what') && aspect !== 'hab' && (aspect === 'cont' ? LW.contRel[person] : aspect === 'past' ? LW.pastRel[person] : LW.fut[person])) out.push('what');
      if (v.q.includes('when') && (aspect === 'past' ? LW.pastRel[person] : aspect === 'fut' ? LW.fut[person] : null)) out.push('when');
    }
    return out;
  }
  function build(spec) {
    const v = V.find((x) => x.id === spec.verb);
    const P = PERSONS.find((x) => x.id === spec.person);
    const a = spec.aspect, mode = spec.mode;
    const objs = v.obj ? OBJ[v.obj] : [];
    const usesObj = !['where', 'what'].includes(mode) && objs.length && (v.objReq || spec.obj != null);
    const o = usesObj ? objs[(spec.obj ?? 0) % objs.length] : null;
    const times = TIME[a] || [];
    const usesTime = spec.time != null && times.length && mode !== 'when' && !v.state;
    const t = usesTime ? times[spec.time % times.length] : null;
    const needs = [];
    const parts = []; // [{ ha, role }] for colouring: who-when, verb, obj, time, q, ba
    const lw = (table) => { const [f, n] = LW[table][spec.person]; needs.push(n); return f; };
    const vp = verbPart(v, a); needs.push(...vp.needs);
    if (o) needs.push(o.needs);
    if (t) needs.push(t.needs);
    let ha;
    if (mode === 'pos' || mode === 'yn') {
      parts.push({ ha: lw(a), role: 'lw' }, { ha: vp.ha, role: 'verb' });
      if (o) parts.push({ ha: o.ha, role: 'obj' });
      if (t) parts.push({ ha: t.ha, role: 'time' });
      ha = parts.map((p) => p.ha).join(' ') + (mode === 'yn' ? '?' : '');
    } else if (mode === 'neg') {
      parts.push({ ha: lw(NEG[a]), role: 'lw' }, { ha: vp.ha, role: 'verb' });
      if (o) parts.push({ ha: o.ha, role: 'obj' });
      if (t) parts.push({ ha: t.ha, role: 'time' });
      if (a !== 'cont') parts.push({ ha: 'ba', role: 'lw' }); // the sandwich: ban … ba, ba zan … ba
      ha = parts.map((p) => p.ha).join(' ');
    } else {
      const [qw, qn] = QWORD[mode]; needs.push(qn);
      let little, verbHa;
      if (a === 'cont') { little = lw('contRel'); verbHa = mode === 'what' ? v.bare : v.cont; if (mode === 'what' && v.bareNeeds) needs.push(v.bareNeeds); }
      else if (a === 'past') { little = lw('pastRel'); verbHa = mode === 'what' ? v.bare : vp.ha; }
      else { little = lw('fut').toLowerCase(); verbHa = mode === 'what' ? v.bare : vp.ha; }
      if (mode === 'where') verbHa = a === 'cont' ? 'zuwa' : 'je';
      parts.push({ ha: qw, role: 'q' }, { ha: little, role: 'lw' }, { ha: verbHa, role: 'verb' });
      if (mode === 'when' && o) parts.push({ ha: o.ha, role: 'obj' });
      if (t) parts.push({ ha: t.ha, role: 'time' });
      ha = parts.map((p) => p.ha).join(' ') + '?';
    }
    return { ha, en: english(v, P, a, mode, o, t), hint: P.hint || '', needs: [...new Set(needs.filter(Boolean))], parts,
      key: `${v.id}:${a}:${mode}`, spec };
  }
  function english(v, P, a, mode, o, t) {
    const E = v.en, third = !!P.third, subj = P.en, Subj = cap(P.en);
    const obj = o && o.en ? ' ' + o.en : '';
    const tm = t ? ' ' + t.en : '';
    const pres = third ? E.s : E.base;
    const dont = third ? "doesn't" : "don't";
    let s;
    if (v.state === 'adj') {
      if (a === 'fut') s = mode === 'neg' ? `${Subj} won't be ${E.adj}` : mode === 'yn' ? `Will ${subj} be ${E.adj}?` : `${Subj} will be ${E.adj}`;
      else s = mode === 'neg' ? cap(P.beNot) + ' ' + E.adj : mode === 'yn' ? cap(P.beQ) + ' ' + E.adj + '?' : cap(P.be) + ' ' + E.adj;
      return s;
    }
    if (v.state === 'verb') return mode === 'neg' ? `${Subj} ${dont} ${E.base}` : mode === 'yn' ? `${cap(P.aux)} ${subj} ${E.base}?` : `${Subj} ${pres}`;
    const q = (x) => x + tm + '?';
    if (mode === 'where') return a === 'cont' ? q(`Where ${P.beQ} going`) : a === 'past' ? q(`Where did ${subj} go`) : q(`Where will ${subj} go`);
    if (mode === 'what') {
      if (a === 'cont') return v.stative ? q(`What ${P.aux} ${subj} ${E.base}`) : q(`What ${P.beQ} ${E.ing}`);
      return a === 'past' ? q(`What did ${subj} ${E.base}`) : q(`What will ${subj} ${E.base}`);
    }
    if (mode === 'when') return a === 'past' ? `When did ${subj} ${E.base}${obj}?` : `When will ${subj} ${E.base}${obj}?`;
    if (a === 'cont') {
      if (v.stative) s = mode === 'neg' ? `${Subj} ${dont} ${E.base}${obj}` : mode === 'yn' ? `${cap(P.aux)} ${subj} ${E.base}${obj}` : `${Subj} ${pres}${obj}`;
      else s = mode === 'neg' ? `${cap(P.beNot)} ${E.ing}${obj}` : mode === 'yn' ? `${cap(P.beQ)} ${E.ing}${obj}` : `${cap(P.be)} ${E.ing}${obj}`;
    } else if (a === 'past') s = mode === 'neg' ? `${Subj} didn't ${E.base}${obj}` : mode === 'yn' ? `Did ${subj} ${E.base}${obj}` : `${Subj} ${E.past}${obj}`;
    else if (a === 'fut') s = mode === 'neg' ? `${Subj} won't ${E.base}${obj}` : mode === 'yn' ? `Will ${subj} ${E.base}${obj}` : `${Subj} will ${E.base}${obj}`;
    else s = mode === 'yn' ? `${cap(P.aux)} ${subj} usually ${E.base}${obj}` : `${Subj} usually ${pres}${obj}`;
    return s + tm + (mode === 'yn' ? '?' : '');
  }
  // Every pattern (verb × tense × kind), each with all its person / word / time variants.
  function allSpecs() {
    const out = [];
    for (const v of V) for (const a of v.asp) for (const P of PERSONS) for (const mode of modesFor(v, a, P.id)) {
      const objs = v.obj && !['where', 'what'].includes(mode) ? OBJ[v.obj] : [];
      const objChoices = objs.length ? (v.objReq ? objs.map((_, i) => i) : [null, ...objs.map((_, i) => i)]) : [null];
      const tChoices = !v.state && !v.noTime && mode !== 'when' ? [null, ...(TIME[a] || []).map((_, i) => i)] : [null];
      for (const obj of objChoices) for (const time of tChoices) out.push({ verb: v.id, person: P.id, aspect: a, mode, obj, time });
    }
    return out;
  }
  return { PERSONS, ASPECTS, LW, OBJ, TIME, V, build, allSpecs, modesFor };
})();
