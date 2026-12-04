#!/usr/bin/env node
/* Downloads picture stories from Storybooks Nigeria (Global Storybooks / African Storybook) for the reading ladder,
   with the English beside each page.
   Hausa → app/js/data/hausa-stories.js   (CC BY 3.0; text only)
   French → app/js/data/french-stories.js (CC BY 3.0 / 4.0 or CC BY-NC 3.0, per story; plus each page's recording,
            read by a native speaker, copied to app/audio/fr/stories/<id>/<page>.mp3)
   Pictures are not copied: the reader loads them from the project's own image bank when online.
   Usage: node tools/fetch-storybooks.js [ha|fr]   (default: ha) */
const fs = require('fs');
const path = require('path');

const LANG = process.argv[2] || 'ha';
const SITE = 'https://global-asp.github.io/storybooks-nigeria/stories/';
const BASE = SITE + LANG + '/';
const APP = path.join(__dirname, '..', 'app');
const SETS = {
  ha: { ids: ['0087', '0327', '0002', '0234', '0001', '0110'], // every Hausa story on the site (checked Dec 2026)
    out: 'hausa-stories.js', name: 'Hausa' },
  // French: the site has 40; these 14 have a native recording of every page and climb from level 1 to 4 (Dec 2026)
  fr: { ids: ['0002', '0008', '0009', '0067', '0129', '0302', '0004', '0234', '0296', '0001', '0158', '0006', '0141', '0291'],
    out: 'french-stories.js', name: 'French', audio: true },
};
const SET = SETS[LANG];
if (!SET) { console.error('Usage: node tools/fetch-storybooks.js [ha|fr]'); process.exit(1); }

const clean = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&#39;|&rsquo;|&lsquo;/g, '’').replace(/&quot;/g, '"').replace(/&amp;/g, '&')
  .replace(/&laquo;/g, '«').replace(/&raquo;/g, '»').replace(/\s+/g, ' ').replace(/« /g, '« ').replace(/ »/g, ' »').trim();
const get = async (url, tries = 4) => {
  for (let i = 1; ; i++) {
    try { const r = await fetch(url); if (!r.ok) throw new Error(r.status + ' ' + url); return r; } catch (e) { if (i >= tries) throw e; await new Promise((ok) => setTimeout(ok, 1500 * i)); }
  }
};

(async () => {
  const stories = [];
  for (const id of SET.ids) {
    const html = await (await get(BASE + id + '/')).text();
    // a page is <div class="columns" id="text02"> (or id first); the cover is text01
    const starts = [...html.matchAll(/<div (?:class="columns" id="text(\d+)"|id="text(\d+)" class="columns")>/g)];
    const blocks = starts.map((m, i) => ({ n: m[1] || m[2], html: html.slice(m.index, i + 1 < starts.length ? starts[i + 1].index : html.length) }));
    const pages = [];
    for (const b of blocks) {
      const def = /class="[^"]*\bdef"[^>]*>([\s\S]*?)<\/(?:div|span|p)>/.exec(b.html);
      const en = /class="[^"]*\bl1"[^>]*>([\s\S]*?)<\/(?:div|span|p)>/.exec(b.html);
      const img = /src="(https:\/\/raw\.githubusercontent\.com\/global-asp\/gsn-imagebank\/[^"]+)"/.exec(b.html);
      const au = /<audio id="audio\d+"[^>]*src="([^"]+\.mp3)"/.exec(b.html);
      const isCover = /<h1>/.test(b.html.slice(0, 800)) && b.n === '01';
      if (!def || !clean(def[1]) || isCover) continue;
      pages.push({ n: b.n, ha: clean(def[1]), en: en ? clean(en[1]) : '', img: img ? img[1] : '', audioUrl: au ? au[1] : '' });
    }
    const title = clean((/<title>([^<]*)<\/title>/.exec(html) || [, ''])[1]).replace(/ - Storybooks Nigeria$/, '');
    const enHtml = await (await get(SITE + 'en/' + id + '/')).text();
    const titleEn = clean((/<title>([^<]*)<\/title>/.exec(enHtml) || [, ''])[1]).replace(/ - Storybooks Nigeria$/, '');
    const level = +((/Level (\d)/.exec(html) || [, 0])[1]);
    const text = clean(html.slice(html.lastIndexOf('Written by')));
    const by = (label, next) => { const r = new RegExp(label + ':?\\s*(.*?)\\s*' + next).exec(text); return r ? r[1].trim() : ''; };
    const lic = /creativecommons\.org\/licenses\/([a-z-]+)\/([\d.]+)/.exec(html);
    const licence = lic ? `CC ${lic[1].toUpperCase()} ${lic[2]}` : 'CC BY 3.0';
    const readBy = by('Read by', 'Language');
    const story = {
      id, level, title, titleEn,
      author: by('Written by', 'Illustrated by'), illustrator: by('Illustrated by', 'Translated by'),
      translator: by('Translated by', readBy ? 'Read by' : 'Language'), ...(readBy ? { readBy } : {}), licence,
      url: BASE + id + '/', pages: [],
    };
    for (const p of pages) {
      const page = { ha: p.ha, en: p.en, img: p.img };
      if (SET.audio && p.audioUrl) {
        const rel = `audio/${LANG}/stories/${id}/${p.n}.mp3`;
        const file = path.join(APP, rel);
        if (!fs.existsSync(file)) {
          fs.mkdirSync(path.dirname(file), { recursive: true });
          fs.writeFileSync(file, Buffer.from(await (await get(p.audioUrl)).arrayBuffer()));
        }
        page.audio = rel;
      }
      story.pages.push(page);
    }
    stories.push(story);
    console.log(`${id} L${level} ${title} — ${story.pages.length} pages${SET.audio ? `, ${story.pages.filter((p) => p.audio).length} recorded` : ''} · ${licence}${readBy ? ' · read by ' + readBy : ''}`);
  }
  const out = `/* ${SET.name} stories for the reading ladder — from Storybooks Nigeria (global-asp.github.io/storybooks-nigeria),
   stories from the African Storybook (africanstorybook.org); each story's licence is in its \`licence\` field.
   Translations by volunteers.${SET.audio ? ' Page recordings (audio/' + LANG + '/stories/) by the reader named in `readBy`.' : ' They may contain small spelling slips.'}
   Generated by tools/fetch-storybooks.js — do not edit by hand. */
window.STORIES = window.STORIES || {};
window.STORIES.${LANG} = ${JSON.stringify(stories, null, 1)};
`;
  fs.writeFileSync(path.join(APP, 'js', 'data', SET.out), out);
  console.log('wrote app/js/data/' + SET.out);
})().catch((e) => { console.error(e); process.exit(1); });
