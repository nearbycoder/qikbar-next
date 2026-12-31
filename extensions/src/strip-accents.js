const OTHER = { ß: 'ss', ẞ: 'SS', æ: 'ae', Æ: 'AE', œ: 'oe', Œ: 'OE', ø: 'o', Ø: 'O', ł: 'l', Ł: 'L', đ: 'd', Đ: 'D', ð: 'd', Ð: 'D', þ: 'th', Þ: 'Th', ı: 'i', ħ: 'h', Ħ: 'H', ŧ: 't', Ŧ: 'T' }
const SPELLED = { ä: 'ae', Ä: 'Ae', ö: 'oe', Ö: 'Oe', ü: 'ue', Ü: 'Ue', å: 'aa', Å: 'Aa', ø: 'oe', Ø: 'Oe' }

// In a word of capitals, Ü is UE and not Ue.
const swap = (text, map) =>
  text.normalize('NFC').replace(/[^\0-\x7f]/g, (c, at, all) => {
    const [before, after] = [all[at - 1] ?? '', all[at + 1] ?? '']
    return /\p{Lu}/u.test(after) || (/\p{Lu}/u.test(before) && !/\p{L}/u.test(after)) ? (map[c]?.toUpperCase() ?? c) : (map[c] ?? c)
  })
// Only on Latin and Greek letters: elsewhere a mark can make a different letter, as in й or が.
const strip = (text) => swap(text, OTHER).normalize('NFD').replace(/([\p{sc=Latin}\p{sc=Greek}])\p{M}+/gu, '$1').normalize('NFC')

export default {
  id: 'strip-accents',
  title: 'Remove Accents',
  about: 'Turn letters such as é, ñ and ø into plain ones.',
  icon: 'language',
  tags: ['Text'],
  items: [
    {
      title: 'Remove Accents',
      keywords: ['diacritics', 'umlaut', 'ascii', 'plain letters', 'normalize', 'special characters'],
      run: ({ selection }) => ({
        title: 'Remove Accents',
        placeholder: 'Type or paste text',
        empty: 'Type a text with accents, such as “Crème brûlée”',
        query: selection.replace(/\s+/g, ' ').trim(),
        wait: 0,
        list(query) {
          const text = query.trim()
          if (!text) return []
          const plain = strip(text)
          const spelled = strip(swap(text, SPELLED))
          const row = (title, hint) => ({ id: hint, title: title.slice(0, 200), hint, icon: 'language', copy: title })
          return [row(plain, plain === text ? 'No accents' : 'Without accents'), ...(spelled !== plain ? [row(spelled, 'German and Nordic spelling')] : [])]
        },
      }),
    },
  ],
}

export const demo = 'remove accents'
export const tests = /* @__PURE__ */ (() => [
  { item: 0, rows: 0, shows: 'Type a text' },
  { item: 0, type: 'Crème brûlée, São Tomé, Việt', rows: 1, first: 'Creme brulee, Sao Tome, Viet', then: { pick: 0, copies: 'Creme brulee, Sao Tome, Viet' } },
  { item: 0, type: 'Müller & Ødegård, Straße', rows: 2, first: 'Muller & Odegard, Strasse', shows: 'Mueller & Oedegaard, Strasse' },
  { name: 'capitals', item: 0, type: 'ÜBER MENÜ, Über', first: 'UBER MENU, Uber', shows: 'UEBER MENUE, Ueber' },
  { name: 'other scripts', item: 0, type: 'Łódź Αθήνα йога が', first: 'Lodz Αθηνα йога が' },
  { name: 'decomposed input', item: 0, type: 'u\u0308ber', first: 'uber', shows: 'ueber' },
  { item: 0, type: 'plain', rows: 1, shows: 'No accents' },
])()
