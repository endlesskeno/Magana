/* Native-speaker recordings, played phrase by phrase ("listen & repeat").
   Both courses are US-government works and free to use. */
window.AUDIO_LIBRARY = {
  ha: [
    {
      group: 'FSI Hausa Basic Course',
      about: 'US Foreign Service Institute, 1963. Nigerian (Kano) Hausa. Each phrase is spoken, then there is a pause for you to repeat it. The book marks tone and vowel length.',
      book: 'books/fsi-hausa-student-text.pdf', bookSize: '9 MB',
      items: [
        ['Greetings', 1], ['Any news?', 14], ['Directions', 23], ['Messages', 32], ['Workers', 45],
        ['Inquiries', 58], ['More inquiries', 71], ["We'll visit you", 83], ['Going?', 94], ['Go to market', 103],
      ].map(([title, page], i) => ({
        id: `fsi-${String(i + 1).padStart(2, '0')}`, title: `Unit ${i + 1} · ${title}`, page: page + 20,
        src: `audio/ha/fsi/fsi-unit-${String(i + 1).padStart(2, '0')}.mp3`,
      })),
    },
    {
      group: 'Peace Corps Hausa (Niger)',
      about: 'Practical lessons: greetings, days, numbers, food, prices, question words. Niger Hausa uses some French loanwords where Nigerian Hausa uses English ones.',
      book: 'books/peace-corps-hausa-lessons.pdf', bookSize: '0.3 MB',
      items: Array.from({ length: 24 }, (_, i) => ({
        id: `pc-${String(i + 1).padStart(2, '0')}`, title: `Lesson ${i + 1}`,
        src: `audio/ha/pc/pc-lesson-${String(i + 1).padStart(2, '0')}.mp3`,
      })),
    },
  ],
};
