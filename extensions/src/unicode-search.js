const LIST = 'https://cdn.jsdelivr.net/gh/latex3/unicode-data@main/UnicodeData.txt'

/** Pairs of character and name. Loaded once, when the list opens, and kept until the page closes. */
let names
const load = () =>
  (names ??= fetch(LIST)
    .then((res) => (res.ok ? res.text() : Promise.reject()))
    .then((text) => [...text.matchAll(/^([\dA-F]+);([^<;]+);(?:[^;]*;){8}([^;]*)/gm)].map(([, code, name, old]) => ({ code, name, all: ` ${name} ${old}` })))
    .catch(() => {
      names = undefined
      throw new Error('The list of characters did not load. Check the connection and try again.')
    }))

function search(all, query) {
  const words = query.toUpperCase().split(/\s+/).filter(Boolean)
  const rank = ({ name }) => (name === words.join(' ')) + words.every((w) => ` ${name}`.includes(' ' + w))
  return all
    .filter((x) => words.every((w) => x.all.includes(' ' + w)))
    // The exact name first, old names last, and short names before long ones.
    .sort((a, b) => rank(b) - rank(a) || a.name.length - b.name.length)
    .slice(0, 200)
    .map(({ code, name }) => {
      const c = String.fromCodePoint(parseInt(code, 16))
      const seen = /\p{M}/u.test(c) ? '◌' + c : /[\p{C}\p{Z}]/u.test(c) ? '·' : c
      return {
        id: code,
        title: `${seen}  ${name.toLowerCase()}`,
        hint: 'U+' + code,
        copy: c,
        actions: [
          { title: 'Copy HTML Entity', icon: 'code', run: () => ({ copy: `&#x${code};` }) },
          { title: 'Copy JavaScript Escape', icon: 'code', run: () => ({ copy: `\\u{${code}}` }) },
          { title: 'Copy Code Point', icon: 'hash', run: () => ({ copy: 'U+' + code }) },
        ],
      }
    })
}

export default {
  id: 'unicode-search',
  title: 'Unicode Search',
  about: 'Find any of 40,000 characters by its official name and copy it.',
  icon: 'search',
  tags: ['Text'],
  items: [
    {
      title: 'Search Unicode Characters',
      keywords: ['symbol', 'special character', 'charmap', 'glyph', 'sign', 'entity'],
      run() {
        load().catch(() => {})
        return {
          title: 'Unicode',
          placeholder: 'Find a character, such as “check mark”',
          empty: 'Type words from a character’s name, such as “double arrow” or “greek omega”',
          async list(query) {
            return query.trim().length < 2 ? [] : search(await load(), query)
          },
        }
      },
    },
  ],
}

export const demo = 'search unicode'
export const live = LIST
const mock = {
  [LIST]: `0007;<control>;Cc;0;BN;;;;;N;BELL;;;;
002F;SOLIDUS;Po;0;CS;;;;;N;SLASH;;;;
0301;COMBINING ACUTE ACCENT;Mn;230;NSM;;;;;N;NON-SPACING ACUTE;;;;
200B;ZERO WIDTH SPACE;Cf;0;BN;;;;;N;;;;;
03D6;GREEK PI SYMBOL;Ll;0;L;<compat> 03C0;;;;N;GREEK SMALL LETTER OMEGA PI;;;;
03C9;GREEK SMALL LETTER OMEGA;Ll;0;L;;;;;N;;;03A9;;03A9
2705;WHITE HEAVY CHECK MARK;So;0;ON;;;;;N;;;;;
2713;CHECK MARK;So;0;ON;;;;;N;;;;;
3400;<CJK Ideograph Extension A, First>;Lo;0;L;;;;;N;;;;;
1F514;BELL;So;0;ON;;;;;N;;;;;`,
}
export const tests = /* @__PURE__ */ (() => [
  { mock, item: 0, rows: 0, shows: 'Type words' },
  { mock, item: 0, type: ' check Mark', rows: 2, first: '✓  check mark', shows: '✅  white heavy check mark', then: { pick: 0, copies: '✓' } },
  { name: 'old names', mock, item: 0, type: 'slash', first: '/  solidus' },
  { name: 'new names before old ones', mock, item: 0, type: 'greek omega', rows: 2, first: 'ω  greek small letter omega' },
  { name: 'marks and spaces', mock, item: 0, type: 'ac', first: '◌\u0301  combining acute accent' },
  { mock, item: 0, type: 'bell', rows: 1, then: { action: 'JavaScript', copies: '\\u{1F514}' } },
  { mock, item: 0, type: 'zero', first: '·  zero width space', then: { pick: 0, copies: '\u200b' } },
  { mock, item: 0, type: 'unobtainium', rows: 0, shows: 'Type words' },
  { mock: { 'https:': 500 }, item: 0, type: 'bell', fails: 'did not load' },
  {
    mock: { [LIST]: [['2192', 'RIGHTWARDS ARROW'], ['21AA', 'RIGHTWARDS ARROW WITH HOOK'], ['21D2', 'RIGHTWARDS DOUBLE ARROW'], ['21E5', 'RIGHTWARDS ARROW TO BAR'], ['27A1', 'BLACK RIGHTWARDS ARROW'], ['27F6', 'LONG RIGHTWARDS ARROW']].map(([code, name]) => `${code};${name};So;0;ON;;;;;N;;;;;`).join('\n') },
    item: 0, type: 'right arrow', preview: true, rows: 6, first: '→  rightwards arrow', shows: '⇒  rightwards double arrow',
  },
])()
