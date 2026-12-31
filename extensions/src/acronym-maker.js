const SMALL = /^(a|an|and|as|at|by|for|from|in|of|on|or|the|to|with)$/i

function rows(query) {
  // “userId” and “self-contained” are two words each.
  const all = query.replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2').match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}'’]*/gu) ?? []
  const main = all.filter((w) => !SMALL.test(w))
  const start = (list, n = 1) => list.map((w) => (/^\d+$/.test(w) ? w : w.slice(0, n)))
  const capital = (w) => w[0].toUpperCase() + w.slice(1).toLowerCase()
  const found = {
    'Main words': start(main).join('').toUpperCase(),
    'All words': start(all).join('').toUpperCase(),
    'With periods': start(main).map((c) => c.toUpperCase() + '.').join(''),
    'Two letters each': start(main, 2).map(capital).join(''),
    'Three letters each': start(main, 3).map(capital).join(''),
    'As a mixed word': main.length > 1 ? capital(main[0].slice(0, 3) + main.at(-1).slice(-3)) : '',
  }
  return Object.entries(found)
    .filter(([, title], i, list) => title && list.findIndex((x) => x[1] === title) === i)
    .map(([hint, title]) => ({ title: title.slice(0, 200), hint, icon: 'text', copy: title, actions: [{ title: 'Copy With Full Name', icon: 'copy', run: () => ({ copy: `${query.trim()} (${title})` }) }] }))
}

export default {
  id: 'acronym-maker',
  title: 'Acronym Maker',
  about: 'Shorten a name or phrase to its initials and other abbreviations.',
  icon: 'text',
  tags: ['Language'],
  items: [
    {
      title: 'Make an Acronym',
      keywords: ['initials', 'abbreviation', 'initialism', 'shorten', 'name', 'portmanteau'],
      run: ({ selection }) => ({
        title: 'Acronym',
        placeholder: 'Type a name or phrase',
        empty: 'Type a phrase, such as “portable network graphics”',
        query: selection.replace(/\s+/g, ' ').trim(),
        wait: 0,
        list: rows,
      }),
    },
  ],
}

export const demo = 'make acronym'
export const tests = [
  { item: 0, rows: 0, shows: 'Type a phrase' },
  { item: 0, type: 'Department of Motor Vehicles', rows: 6, first: 'DMV', shows: ['DOMV', 'D.M.V.', 'DeMoVe', 'DepMotVeh', 'Deples'], then: { pick: 0, copies: 'DMV' } },
  { item: 0, type: 'World Wide Web 2024', first: 'WWW2024', then: { action: 'Full Name', copies: 'World Wide Web 2024 (WWW2024)' } },
  { item: 0, type: 'élan vital', first: 'ÉV' },
  { item: 0, type: 'the', first: 'T', rows: 1 },
  { item: 0, type: '?!', rows: 0 },
]
