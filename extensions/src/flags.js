const HOME = { England: 'eng', Scotland: 'sct', Wales: 'wls' }
const KNOWN = { GB: 'uk great britain', US: 'usa america', AE: 'uae', TR: 'turkey', NL: 'holland', CI: 'ivory coast' }

/** A flag is its two letters, written with special characters. */
const flag = (code) => String.fromCodePoint(...[...code].map((c) => c.charCodeAt(0) + 127397))
/** The nations of the United Kingdom are a black flag followed by invisible letters. */
const nation = (code) => String.fromCodePoint(127988, ...[...'gb' + code].map((c) => c.charCodeAt(0) + 917504), 917631)

function cells() {
  const names = new Intl.DisplayNames('en', { type: 'region', fallback: 'none' })
  const cell = (title, icon, code = '') => ({ id: icon, title, icon, copy: icon, keywords: [code, KNOWN[code] ?? '', title.replace(/’/g, "'")] })
  const letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']
  // The browser knows which pairs of letters are flags, and their names.
  return letters
    .flatMap((a) => letters.map((b) => a + b))
    .filter((code) => /^\p{RGI_Emoji_Flag_Sequence}$/v.test(flag(code)) && names.of(code))
    .map((code) => cell(names.of(code), flag(code), code))
    .concat(Object.entries(HOME).map(([name, code]) => cell(name, nation(code))))
    .sort((a, b) => a.title.localeCompare(b.title))
}

export default {
  id: 'flags',
  title: 'Flags',
  about: 'Find a country’s flag and copy it as an emoji.',
  icon: 'flag',
  tags: ['Knowledge'],
  items: [
    {
      title: 'Flags',
      keywords: ['emoji', 'country', 'countries'],
      run: () => ({ title: 'Flags', placeholder: 'Country or code', empty: 'No flag by that name', columns: 4, grid: cells() }),
    },
  ],
}

export const demo = 'flags'
export const tests = [
  { item: 0, min: 258, first: 'Afghanistan', then: [{ type: 'brazil', rows: 1 }, { enter: true, copies: '🇧🇷' }] },
  { item: 0, type: 'scotland', rows: 1, then: { enter: true, copies: '🏴󠁧󠁢󠁳󠁣󠁴󠁿' } },
  { item: 0, type: 'uk', check: ({ rows }) => rows.some((r) => r.icon === '🇬🇧') },
  { item: 0, type: 'european', first: 'European Union' },
  { item: 0, check: ({ rows }) => ['🇽🇰', '🇹🇼', '🇵🇸', '🇺🇳', '🇿🇼'].every((f) => rows.some((r) => r.icon === f)) },
  { item: 0, type: 'narnia', rows: 0, shows: 'No flag' },
]
