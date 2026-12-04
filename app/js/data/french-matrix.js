/* The Matrix — Magana's conversation generator for French.
   Same idea as hausa-matrix.js: who × when × a few verbs, grown outward with a place, a thing, a time, "not" and questions.
   The six "when" boxes follow Language Transfer's road: now (je parle), the past (j'ai parlé / je suis allé),
   and the four helpers that take a whole verb after them — je vais, je veux, je peux, je dois + parler.

   SAFETY RULES (so practice never drills mistakes):
   1. Nothing is glued together freely. Every verb lists, by hand, its forms for each person (je viens, vous venez —
      and no "il" form until the course teaches it), its past (avoir or être), and the words it may take.
      Pairings that would be unnatural are simply not listed. Only the regular joins are done by code:
      je → j', ne → n', que → qu' before a vowel; un/une → de after "pas" (written per word below).
   2. Every sentence only unlocks once all its words have been met in the lessons. Unlike Hausa, the step ids
      are not written by hand: they are looked up in the course (the first New card or teach step with that word).
      `node tools/check-matrix.js` checks every possible sentence.
   3. A French speaker can check one example of every pattern (Learn → Matrix → Check with a speaker);
      a pattern marked "not natural" is never generated again.
   Agreement: être verbs and adjectives add -e for a woman (je suis allée, elle est fatiguée). "Je" follows
   Settings → "I'm a man / woman"; tu and vous use the man's form, and the hint says so. "On" (= we) is
   left out of those sentences (it would need the plural: on est allés).
   STATUS: written by Claude from the course's own forms — NOT yet checked by a native speaker. */
window.MATRIX = window.MATRIX || {};
window.MATRIX.fr = (() => {
  const course = (window.COURSE || {}).fr;
  if (!course) return undefined;

  // ---- which step first teaches each word (same tokens as tools/check-lessons.js) ----
  const tokens = (s) => s.toLowerCase().replace(/[’`]/g, "'").replace(/[«»“”"?!.,…:;()]/g, ' ')
    .split(/[\s-]+/).flatMap((w) => { const m = /^(c|j|l|n|d|m|t|s|qu|jusqu)'(.+)$/.exec(w); return m ? [m[1] + "'", m[2]] : [w]; })
    .filter(Boolean);
  const first = new Map();
  let pending = [];
  for (const u of course.units) for (const st of u.steps) {
    if (st.t === 'teach') { if (st.words) pending.push(...st.words.flatMap(tokens)); continue; }
    if (!st.id) continue;
    pending.forEach((w) => { if (!first.has(w)) first.set(w, st.id); }); pending = []; // met once the step after the teach is done
    if (st.t === 'meet') tokens(st.ha || st.fr).forEach((w) => { if (!first.has(w)) first.set(w, st.id); });
  }
  const needsOf = (text) => tokens(text).map((w) => first.get(w) || 'missing:' + w);

  // ---- who ----
  const PERSONS = [
    { id: 'i', en: 'I', who: ['I', 'je'], be: "I'm", beNot: "I'm not", beQ: 'am I', aux: 'do', have: 'have' },
    { id: 'tu', en: 'you', hint: 'to a friend', who: ['you', 'tu'], be: "you're", beNot: "you aren't", beQ: 'are you', aux: 'do', have: 'have' },
    { id: 'vous', en: 'you', hint: 'polite', who: ['you', 'vous'], be: "you're", beNot: "you aren't", beQ: 'are you', aux: 'do', have: 'have' },
    { id: 'he', en: 'he', who: ['he', 'il'], be: "he's", beNot: "he isn't", beQ: 'is he', aux: 'does', have: 'has', third: true },
    { id: 'she', en: 'she', who: ['she', 'elle'], be: "she's", beNot: "she isn't", beQ: 'is she', aux: 'does', have: 'has', third: true },
    { id: 'on', en: 'we', who: ['we', 'on'], be: "we're", beNot: "we aren't", beQ: 'are we', aux: 'do', have: 'have' },
  ];
  const SUBJ = { i: 'je', tu: 'tu', vous: 'vous', he: 'il', she: 'elle', on: 'on' };
  // the helper verbs, every form by hand (a missing person = not taught yet)
  const AUX = {
    avoir: { i: 'ai', tu: 'as', vous: 'avez', he: 'a', she: 'a', on: 'a' },
    etre: { i: 'suis', tu: 'es', vous: 'êtes', he: 'est', she: 'est', on: 'est' },
    aller: { i: 'vais', tu: 'vas', vous: 'allez', he: 'va', she: 'va', on: 'va' },
    vouloir: { i: 'veux', tu: 'veux', vous: 'voulez', he: 'veut', she: 'veut', on: 'veut' },
    pouvoir: { i: 'peux', tu: 'peux', vous: 'pouvez', he: 'peut', she: 'peut', on: 'peut' },
    devoir: { i: 'dois', tu: 'dois', vous: 'devez' },
  };
  const ASPECTS = [
    { id: 'now', label: 'Now', en: 'present' },
    { id: 'past', label: 'Past', en: 'did / has done' },
    { id: 'fut', label: 'Going to', en: 'je vais + verb', aux: 'aller' },
    { id: 'want', label: 'Want', en: 'je veux + verb', aux: 'vouloir' },
    { id: 'can', label: 'Can', en: 'je peux + verb', aux: 'pouvoir' },
    { id: 'must', label: 'Must', en: 'je dois + verb', aux: 'devoir' },
  ];
  const HELPER = { fut: 'aller', want: 'vouloir', can: 'pouvoir', must: 'devoir' };
  // the grid's little words: [form, step that teaches it]
  const LW = {};
  for (const a of ASPECTS) {
    LW[a.id] = {};
    for (const P of PERSONS) {
      const f = a.id === 'now' ? SUBJ[P.id] : a.id === 'past' ? AUX.avoir[P.id] : AUX[HELPER[a.id]][P.id];
      if (f) LW[a.id][P.id] = [f, first.get(f) || 'missing:' + f];
    }
  }

  // ---- words that fill the verb's slot ----  neg: the form after "pas" (un taxi → de taxi)
  const W = (fr, en, more) => ({ fr, en, ...(more || {}) });
  const OBJ = {
    to: [W('au marché', 'to the market'), W('à la banque', 'to the bank'), W('à la maison', 'home'), W('au bureau', 'to the office'), W('à Abuja', 'to Abuja')],
    at: [W('à la maison', 'at home'), W('au bureau', 'at the office'), W('au marché', 'at the market'), W('à la banque', 'at the bank'), W('à Abuja', 'in Abuja'), W('ici', 'here')],
    come: [W('ici', 'here'), W('avec moi', 'with me', { notFor: ['i', 'on'] }), W('au bureau', 'to the office'), W('à la maison', 'home')],
    arrive: [W('à Abuja', 'in Abuja'), W('au bureau', 'at the office')],
    stay: [W('ici', 'here'), W('à la maison', 'at home'), W('à Abuja', 'in Abuja')],
    home: [W('à la maison', 'home')],
    work: [W('ici', 'here'), W('au bureau', 'at the office')],
    eat: [W('ici', 'here')],
    lang: [W('français', 'French'), W('anglais', 'English'), W('haoussa', 'Hausa')],
    buy: [W('ça', 'that'), W("de l'eau", 'water', { neg: "d'eau" })],
    look: [W('un taxi', 'a taxi', { neg: 'de taxi' }), W('la banque', 'the bank'), W('le marché', 'the market'), W('une banque', 'a bank', { neg: 'de banque' })],
    take: [W('un taxi', 'a taxi', { neg: 'de taxi' })],
    see: [W('ça', 'that')],
    say: [W('ça', 'that'), W('oui', 'yes'), W('non', 'no')],
    do: [W('ça', 'that')],
    have: [W('un problème', 'a problem', { neg: 'de problème', enNeg: 'a problem' })],
    adj: [W('fatigué', 'tired', { f: 'fatiguée' }), W('prêt', 'ready', { f: 'prête' }), W('sûr', 'sure', { f: 'sûre' }), W('content', 'happy', { f: 'contente' })],
  };
  const T = (fr, en) => ({ fr, en });
  const TIME = {
    now: [T('maintenant', 'now'), T("aujourd'hui", 'today')],
    past: [T('hier', 'yesterday'), T('ce matin', 'this morning'), T("aujourd'hui", 'today')],
    fut: [T('demain', 'tomorrow'), T('ce soir', 'this evening'), T('lundi', 'on Monday'), T('la semaine prochaine', 'next week')],
    want: [T('maintenant', 'now'), T('demain', 'tomorrow'), T('ce soir', 'this evening')],
    can: [T('demain', 'tomorrow'), T("aujourd'hui", 'today'), T('ce soir', 'this evening')],
    must: [T('maintenant', 'now'), T('demain', 'tomorrow'), T("aujourd'hui", 'today')],
  };

  // ---- the verbs: every form written out by hand ----
  // pres: present forms per person (missing = not taught → never generated). pp + aux: the past.
  // agree: être verbs, the past adds -e for a woman. prog: English uses -ing for the present (je vais = I'm going).
  // asp: the boxes it may be used in. q: question words that suit it. noTime: never add a time word (noTimeNow: not in the present).
  const reg = (stem) => ({ i: stem + 'e', tu: stem + 'es', vous: stem + 'ez', he: stem + 'e', she: stem + 'e', on: stem + 'e' });
  const V = [
    { id: 'aller', label: 'aller', inf: 'aller', pres: AUX.aller, pp: 'allé', aux: 'etre', agree: true, obj: 'to', objReq: true, prog: true,
      en: { base: 'go', s: 'goes', ing: 'going', past: 'went' }, asp: ['now', 'past', 'fut', 'want', 'can', 'must'], q: ['where', 'when'] },
    { id: 'venir', label: 'venir', inf: 'venir', pres: { i: 'viens', tu: 'viens', vous: 'venez' }, pp: 'venu', aux: 'etre', agree: true, obj: 'come', prog: true,
      en: { base: 'come', s: 'comes', ing: 'coming', past: 'came' }, asp: ['now', 'past', 'fut', 'want', 'can', 'must'], q: ['when'] },
    { id: 'parler', label: 'parler', inf: 'parler', pres: reg('parl'), pp: 'parlé', aux: 'avoir', obj: 'lang', objReq: true, noTimeNow: true,
      en: { base: 'speak', s: 'speaks', ing: 'speaking', past: 'spoke' }, asp: ['now', 'past', 'fut', 'want', 'can', 'must'], q: [] },
    { id: 'manger', label: 'manger', inf: 'manger', pres: reg('mang'), pp: 'mangé', aux: 'avoir', obj: 'eat', prog: true,
      en: { base: 'eat', s: 'eats', ing: 'eating', past: 'ate' }, asp: ['now', 'past', 'fut', 'want', 'can', 'must'], q: ['what', 'where', 'when'] },
    { id: 'chercher', label: 'chercher', inf: 'chercher', pres: reg('cherch'), pp: 'cherché', aux: 'avoir', obj: 'look', objReq: true, prog: true,
      en: { base: 'look for', s: 'looks for', ing: 'looking for', past: 'looked for' }, asp: ['now', 'past', 'fut', 'must'], q: ['what'] },
    { id: 'comprendre', label: 'comprendre', inf: 'comprendre', pres: { i: 'comprends', tu: 'comprends', vous: 'comprenez' }, pp: 'compris', aux: 'avoir', noTime: true,
      en: { base: 'understand', s: 'understands', ing: 'understanding', past: 'understood' }, asp: ['now', 'past'], q: [] },
    { id: 'acheter', label: 'acheter', inf: 'acheter', pp: 'acheté', aux: 'avoir', obj: 'buy', objReq: true,
      en: { base: 'buy', s: 'buys', ing: 'buying', past: 'bought' }, asp: ['past', 'fut', 'want', 'can', 'must'], q: ['what'] },
    { id: 'faire', label: 'faire', inf: 'faire', pp: 'fait', aux: 'avoir', obj: 'do', objReq: true,
      en: { base: 'do', s: 'does', ing: 'doing', past: 'did' }, asp: ['past', 'fut', 'want', 'can', 'must'], q: ['what', 'when'] },
    { id: 'prendre', label: 'prendre', inf: 'prendre', pp: 'pris', aux: 'avoir', obj: 'take', objReq: true,
      en: { base: 'take', s: 'takes', ing: 'taking', past: 'took' }, asp: ['past', 'fut', 'want', 'can', 'must'], q: ['when'] },
    { id: 'voir', label: 'voir', inf: 'voir', pp: 'vu', aux: 'avoir', obj: 'see', objReq: true,
      en: { base: 'see', s: 'sees', ing: 'seeing', past: 'saw' }, asp: ['past', 'want', 'can'], q: ['what'] },
    { id: 'dire', label: 'dire', inf: 'dire', pp: 'dit', aux: 'avoir', obj: 'say', objReq: true,
      en: { base: 'say', s: 'says', ing: 'saying', past: 'said' }, asp: ['past', 'can', 'must'], q: ['what'] },
    { id: 'arriver', label: 'arriver', inf: 'arriver', pp: 'arrivé', aux: 'etre', agree: true, obj: 'arrive',
      en: { base: 'arrive', s: 'arrives', ing: 'arriving', past: 'arrived' }, asp: ['past', 'fut', 'can', 'must'], q: ['when'] },
    { id: 'partir', label: 'partir', inf: 'partir', pp: 'parti', aux: 'etre', agree: true,
      en: { base: 'leave', s: 'leaves', ing: 'leaving', past: 'left' }, asp: ['past', 'fut', 'want', 'can', 'must'], q: ['when'] },
    { id: 'rester', label: 'rester', inf: 'rester', pp: 'resté', aux: 'etre', agree: true, obj: 'stay',
      en: { base: 'stay', s: 'stays', ing: 'staying', past: 'stayed' }, asp: ['past', 'fut', 'want', 'can', 'must'], q: [] },
    { id: 'rentrer', label: 'rentrer', inf: 'rentrer', pp: 'rentré', aux: 'etre', agree: true, obj: 'home',
      en: { base: 'go home', s: 'goes home', ing: 'going home', past: 'went home' }, asp: ['past', 'fut', 'want', 'must'], q: ['when'] },
    { id: 'travailler', label: 'travailler', inf: 'travailler', pres: { i: 'travaille', he: 'travaille', she: 'travaille', on: 'travaille' }, obj: 'work',
      en: { base: 'work', s: 'works', ing: 'working', past: 'worked' }, asp: ['now', 'fut', 'want', 'can', 'must'], q: ['where'] },
    { id: 'payer', label: 'payer', inf: 'payer',
      en: { base: 'pay', s: 'pays', ing: 'paying', past: 'paid' }, asp: ['fut', 'can', 'must'], q: ['where', 'when'] },
    { id: 'repeter', label: 'répéter', inf: 'répéter', noTime: true,
      en: { base: 'repeat', s: 'repeats', ing: 'repeating', past: 'repeated' }, asp: ['can'], q: [] },
    { id: 'avoir', label: 'avoir', pres: AUX.avoir, pp: 'eu', aux: 'avoir', obj: 'have', objReq: true,
      en: { base: 'have', s: 'has', ing: 'having', past: 'had' }, asp: ['now', 'past'], q: [] },
    { id: 'etre', label: 'être', pres: AUX.etre, state: true, agree: true, obj: 'adj', objReq: true,
      en: { base: 'be (tired, ready…)' }, asp: ['now'], q: [] },
    { id: 'etreA', label: 'être à', pres: AUX.etre, place: true, obj: 'at', objReq: true,
      en: { base: 'be (somewhere)' }, asp: ['now'], q: ['where'] },
  ];
  const QW = { where: 'Où est-ce que', what: "Qu'est-ce que", when: 'Quand est-ce que' };

  // ---- building one sentence ----
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  // the person's form of the first verb in the sentence (null = not taught / not allowed)
  function finite(v, a, p) {
    if (a === 'now') return v.pres ? v.pres[p] || null : null;
    if (a === 'past') return v.pp ? AUX[v.aux][p] || null : null;
    return v.inf ? AUX[HELPER[a]][p] || null : null;
  }
  const agrees = (v, a) => v.agree && (v.state || a === 'past');
  function available(v, a, p) {
    if (!v.asp.includes(a) || !finite(v, a, p)) return false;
    if (p === 'on' && agrees(v, a)) return false; // would need the plural: on est allés
    return true;
  }
  function modesFor(v, a, p) {
    if (!available(v, a, p)) return [];
    const out = ['pos', 'neg'];
    const iAsks = ['can', 'must'].includes(a); // "Je peux voir ?", "Qu'est-ce que je dois faire ?"
    if (p !== 'i' || iAsks) {
      out.push('yn');
      if (v.q.includes('where') && (a !== 'now' || v.id === 'aller' || v.id === 'etreA')) out.push('where');
      if (v.q.includes('what')) out.push('what');
      if (v.q.includes('when') && a !== 'now') out.push('when');
    }
    return out;
  }
  // je → j', ne → n', que → qu' before a vowel — inside a piece, and across two pieces (the word moves over).
  const ELIDE = /\b(j|n|qu)e (?=[aeiouyéèêàâîôû])/gi;
  function elide(parts) {
    for (const x of parts) x.ha = x.ha.replace(ELIDE, "$1'");
    for (let i = 0; i < parts.length - 1; i++) {
      const m = /(^|\s)(je|ne|que)$/i.exec(parts[i].ha);
      if (m && /^[aeiouyéèêàâîôû]/i.test(parts[i + 1].ha)) {
        parts[i].ha = parts[i].ha.slice(0, m.index).trim();
        parts[i + 1].ha = m[2].slice(0, -1) + "'" + parts[i + 1].ha;
      }
    }
    return parts.filter((x) => x.ha);
  }
  // opts.me: 'f' → je takes the woman's forms (je suis allée, je suis fatiguée)
  // opts.you: set when the question is put to the learner (Talk about you): tu / vous then agree with them
  function build(spec, opts = {}) {
    const v = V.find((x) => x.id === spec.verb);
    const P = PERSONS.find((x) => x.id === spec.person);
    const a = spec.aspect, mode = spec.mode, p = spec.person;
    // opts.you: 'm' | 'f' when the question is put to the learner (Talk about you): tu / vous agree with them
    const fem = p === 'she' || (p === 'i' && opts.me === 'f') || ((p === 'tu' || p === 'vous') && opts.you === 'f');
    const objs = v.obj ? OBJ[v.obj] : [];
    const usesObj = !['where', 'what'].includes(mode) && objs.length && (v.objReq || spec.obj != null);
    const o = usesObj ? objs[(spec.obj ?? 0) % objs.length] : null;
    const times = TIME[a] || [];
    const t = spec.time != null && times.length && !v.noTime && !v.state ? times[spec.time % times.length] : null;
    const neg = mode === 'neg';
    const subj = SUBJ[p], fin = finite(v, a, p);
    const parts = [];
    if (QW[mode]) parts.push({ ha: QW[mode], role: 'q' });
    if (a === 'now') {
      // the verb itself carries the person: je parle · je ne parle pas
      if (neg) parts.push({ ha: subj + ' ne', role: 'lw' }, { ha: fin, role: 'verb' }, { ha: 'pas', role: 'lw' });
      else parts.push({ ha: subj, role: 'lw' }, { ha: fin, role: 'verb' });
    } else {
      // a helper carries the person: j'ai parlé · je vais parler · je ne suis pas allé
      const rest = a === 'past' ? v.pp + (v.agree && fem ? 'e' : '') : v.inf;
      parts.push({ ha: neg ? `${subj} ne ${fin} pas` : `${subj} ${fin}`, role: 'lw' }, { ha: rest, role: 'verb' });
    }
    if (o) parts.push({ ha: v.state ? (fem && o.f ? o.f : o.fr) : (neg && o.neg ? o.neg : o.fr), role: 'obj' });
    if (t) parts.push({ ha: t.fr, role: 'time' });
    const clean = elide(parts);
    const isQ = mode !== 'pos' && mode !== 'neg';
    const ha = cap(clean.map((x) => x.ha).join(' ')) + (isQ ? ' ?' : '');
    const agreeShows = agrees(v, a);
    const hint = [P.hint, agreeShows && (p === 'tu' || p === 'vous') && !opts.you ? 'to a man' : ''].filter(Boolean).join(', ');
    return { ha, en: english(v, P, a, mode, o, t), hint, needs: [...new Set(needsOf(ha))], parts: clean,
      key: `fr/${v.id}:${a}:${mode}`, spec };
  }  function english(v, P, a, mode, o, t) {
    const E = v.en, Subj = cap(P.en), subj = P.en, third = !!P.third;
    const obj = o ? ' ' + (mode === 'neg' && o.enNeg ? o.enNeg : o.en) : '';
    const tm = t ? ' ' + t.en : '';
    const pres = third ? E.s : E.base;
    const dont = third ? "doesn't" : "don't", Do = cap(P.aux);
    const end = (s) => s + tm + (mode === 'pos' || mode === 'neg' ? '' : '?');
    if (v.state) return end(mode === 'neg' ? `${cap(P.beNot)}${obj}` : mode === 'yn' ? `${cap(P.beQ)}${obj}` : `${cap(P.be)}${obj}`);
    if (v.place) {
      if (mode === 'where') return end(`Where ${P.beQ}`);
      return end(mode === 'neg' ? `${cap(P.beNot)}${obj}` : mode === 'yn' ? `${cap(P.beQ)}${obj}` : `${cap(P.be)}${obj}`);
    }
    // the English verb phrase for each box
    const has = third ? 'has' : 'have';
    const wh = { where: 'Where', what: 'What', when: 'When' }[mode];
    if (a === 'now') {
      if (wh) return end(v.prog ? `${wh} ${P.beQ} ${E.ing}` : `${wh} ${P.aux} ${subj} ${E.base}`);
      if (v.prog) return end(mode === 'neg' ? `${cap(P.beNot)} ${E.ing}${obj}` : mode === 'yn' ? `${cap(P.beQ)} ${E.ing}${obj}` : `${cap(P.be)} ${E.ing}${obj}`);
      return end(mode === 'neg' ? `${Subj} ${dont} ${E.base}${obj}` : mode === 'yn' ? `${Do} ${subj} ${E.base}${obj}` : `${Subj} ${pres}${obj}`);
    }
    if (a === 'past') {
      if (wh) return end(`${wh} did ${subj} ${E.base}${mode === 'when' ? obj : ''}`);
      return end(mode === 'neg' ? `${Subj} didn't ${E.base}${obj}` : mode === 'yn' ? `Did ${subj} ${E.base}${obj}` : `${Subj} ${E.past}${obj}`);
    }
    const objQ = mode === 'when' ? obj : '';
    if (a === 'fut') {
      if (wh) return end(`${wh} ${P.beQ} going to ${E.base}${objQ}`);
      return end(mode === 'neg' ? `${cap(P.beNot)} going to ${E.base}${obj}` : mode === 'yn' ? `${cap(P.beQ)} going to ${E.base}${obj}` : `${cap(P.be)} going to ${E.base}${obj}`);
    }
    if (a === 'want') {
      if (wh) return end(`${wh} ${P.aux} ${subj} want to ${E.base}${objQ}`);
      return end(mode === 'neg' ? `${Subj} ${dont} want to ${E.base}${obj}` : mode === 'yn' ? `${Do} ${subj} want to ${E.base}${obj}` : `${Subj} ${third ? 'wants' : 'want'} to ${E.base}${obj}`);
    }
    if (a === 'can') {
      if (wh) return end(`${wh} can ${subj} ${E.base}${objQ}`);
      return end(mode === 'neg' ? `${Subj} can't ${E.base}${obj}` : mode === 'yn' ? `Can ${subj} ${E.base}${obj}` : `${Subj} can ${E.base}${obj}`);
    }
    // must
    if (wh) return end(`${wh} ${P.aux} ${subj} have to ${E.base}${objQ}`);
    return end(mode === 'neg' ? `${Subj} mustn't ${E.base}${obj}` : mode === 'yn' ? `${Do} ${subj} have to ${E.base}${obj}` : `${Subj} ${has} to ${E.base}${obj}`);
  }
  // Every pattern (verb × box × kind), each with all its person / word / time variants.
  function allSpecs() {
    const out = [];
    for (const v of V) for (const a of v.asp) for (const P of PERSONS) for (const mode of modesFor(v, a, P.id)) {
      const objs = v.obj && !['where', 'what'].includes(mode) ? OBJ[v.obj] : [];
      const fit = objs.map((o, i) => (o.notFor && o.notFor.includes(P.id) ? null : i)).filter((i) => i != null);
      const objChoices = objs.length ? (v.objReq ? fit : [null, ...fit]) : [null];
      const timeOk = !v.noTime && !v.state && mode !== 'when' && !(v.noTimeNow && a === 'now');
      const tChoices = timeOk ? [null, ...(TIME[a] || []).map((_, i) => i)] : [null];
      for (const obj of objChoices) for (const time of tChoices) out.push({ verb: v.id, person: P.id, aspect: a, mode, obj, time });
    }
    return out;
  }
  // "Talk about you" asks with vous; your answers use je.
  return { PERSONS, ASPECTS, LW, OBJ, TIME, V, build, allSpecs, modesFor, askPerson: 'vous', tokens };
})();
