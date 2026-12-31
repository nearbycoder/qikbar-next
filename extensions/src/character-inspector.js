// First character and length of each block, both divided by 16 and in base 36, then its name.
const BLOCKS = '0 8 Basic Latin|8 8 Latin-1 Supplement|g 8 Latin Extended-A|o d Latin Extended-B|11 6 IPA Extensions|17 5 Spacing Modifier Letters|1c 7 Combining Diacritical Marks|1j 9 Greek and Coptic|1s g Cyrillic|2b 6 Armenian|2h 7 Hebrew|2o g Arabic|40 8 Devanagari|48 8 Bengali|4g 8 Gurmukhi|4o 8 Gujarati|4w 8 Oriya|54 8 Tamil|5c 8 Telugu|5k 8 Kannada|5s 8 Malayalam|60 8 Sinhala|68 8 Thai|6g 8 Lao|6o g Tibetan|74 a Myanmar|7e 6 Georgian|7k g Hangul Jamo|80 o Ethiopic|8q 6 Cherokee|ag 8 Khmer|ao b Mongolian|cw 8 Phonetic Extensions|dc g Latin Extended Additional|ds g Greek Extended|e8 7 General Punctuation|ef 3 Superscripts and Subscripts|ei 3 Currency Symbols|el 3 Combining Diacritical Marks for Symbols|eo 5 Letterlike Symbols|et 4 Number Forms|ex 7 Arrows|f4 g Mathematical Operators|fk g Miscellaneous Technical|g0 4 Control Pictures|g6 a Enclosed Alphanumerics|gg 8 Box Drawing|go 2 Block Elements|gq 6 Geometric Shapes|gw g Miscellaneous Symbols|hc c Dingbats|hr 1 Supplemental Arrows-A|hs g Braille Patterns|i8 8 Supplemental Arrows-B|j4 g Miscellaneous Symbols and Arrows|kg 8 Supplemental Punctuation|lc 4 CJK Symbols and Punctuation|lg 6 Hiragana|lm 6 Katakana|n4 bg CJK Unified Ideographs Extension A|yo 10g CJK Unified Ideographs|24g jf Hangul Syllables|2rk b4 Private Use Area|33k 5 Alphabetic Presentation Forms|33p 17 Arabic Presentation Forms-A|34w 1 Variation Selectors|353 9 Arabic Presentation Forms-B|35c f Halfwidth and Fullwidth Forms|35r 1 Specials|5s0 1s Mathematical Alphanumeric Symbols|64w g Enclosed Alphanumeric Supplement|65s 1c Miscellaneous Symbols and Pictographs|674 5 Emoticons|67c 8 Transport and Map Symbols|68g g Supplemental Symbols and Pictographs|693 9 Symbols and Pictographs Extended-A|6bk 226 CJK Unified Ideographs Extension B|188w 8 Tags'
const KINDS = { Lu: 'uppercase letter', Ll: 'lowercase letter', L: 'letter', M: 'combining mark', Nd: 'digit', N: 'number', Sc: 'currency symbol', Sm: 'math symbol', S: 'symbol', P: 'punctuation', Zs: 'space', Z: 'separator', Cc: 'control character', Cf: 'invisible format character', Co: 'private use', Cs: 'half of a surrogate pair', C: 'unassigned' }

const block = (code) => BLOCKS.split('|').map((b) => b.match(/(\S+) (\S+) (.*)/)).find(([, from, size]) => code >> 4 >= parseInt(from, 36) && code >> 4 < parseInt(from, 36) + parseInt(size, 36))?.[3]
const kind = (c) => KINDS[Object.keys(KINDS).find((k) => new RegExp(`\\p{${k}}`, 'u').test(c))]
const hex = (n, size) => n.toString(16).toUpperCase().padStart(size, '0')

function row(c, i) {
  const code = c.codePointAt(0)
  const point = 'U+' + hex(code, 4)
  const half = /\p{Cs}/u.test(c)
  const units = c.length > 1 ? [c.charCodeAt(0), c.charCodeAt(1)] : [code]
  const forms = {
    'Code point': point,
    Decimal: String(code),
    'UTF-8': half ? '' : [...new TextEncoder().encode(c)].map((b) => hex(b, 2)).join(' '),
    'UTF-16': units.map((u) => hex(u, 4)).join(' '),
    HTML: `&#x${hex(code)};`,
    CSS: `\\${hex(code)}`,
    JavaScript: code > 0xffff ? `\\u{${hex(code)}}` : `\\u${hex(code, 4)}`,
    URL: half ? '' : encodeURIComponent(c),
  }
  const name = [block(code), kind(c)].filter(Boolean).join(', ')
  return {
    id: String(i),
    // Marks sit on a circle; what can't be seen is described.
    title: /[\p{C}\p{Z}]/u.test(c) ? kind(c) : /\p{M}/u.test(c) ? '◌' + c : c,
    subtitle: name,
    hint: point,
    detail: `# ${/[\p{C}\p{Z}]/u.test(c) ? point : c.replace(/[!-/:-@[-`{-~]/, '\\$&')}\n\n${name}\n\n${Object.entries(forms).filter((f) => f[1]).map(([k, v]) => `- ${k}: \`${v}\``).join('\n')}`,
    copy: point,
    actions: Object.entries(forms).slice(2).filter((f) => f[1]).map(([k, v]) => ({ title: `Copy ${k}`, icon: 'copy', run: () => ({ copy: v }) })),
  }
}

const CODE = /^U\+([\da-f]{2,5}|10[\da-f]{4})$/i

export default {
  id: 'character-inspector',
  title: 'Character Inspector',
  about: 'See the code point, kind and bytes of every character in a text.',
  icon: 'search',
  tags: ['Text'],
  items: [
    {
      title: 'Inspect Characters',
      keywords: ['unicode', 'code point', 'utf-8', 'utf-16', 'bytes', 'character code', 'charcode', 'html entity', 'escape'],
      run: ({ selection }) => ({
        title: 'Characters',
        placeholder: 'Type or paste text',
        empty: 'Type characters to look at them one by one',
        query: selection.slice(0, 500),
        split: true,
        wait: 0,
        list: (query) => [...query].slice(0, 500).map(row),
      }),
    },
  ],
  sources: [
    {
      title: 'Unicode Character',
      match: CODE,
      top: true,
      search(query) {
        const c = String.fromCodePoint(parseInt(query.slice(2), 16))
        return [{ ...row(c, 0), copy: c }]
      },
    },
  ],
}

export const demo = 'inspect characters'
export const tests = /* @__PURE__ */ (() => [
  { item: 0, type: '☕ Café', preview: true, rows: 6, first: '☕', shows: ['Miscellaneous Symbols', 'U+2615', 'UTF-8: `E2 98 95`', 'U+00E9'] },
  { item: 0, rows: 0, shows: 'Type characters' },
  { item: 0, type: 'é', rows: 1, shows: ['Latin-1 Supplement, lowercase letter', 'U+00E9', 'Decimal: `233`', 'UTF-8: `C3 A9`', 'HTML: `&#xE9;`', 'JavaScript: `\\u00E9`', 'URL: `%C3%A9`'], then: { pick: 0, copies: 'U+00E9' } },
  { name: 'emoji with a joiner', item: 0, type: '😀\u200d', rows: 2, shows: ['Emoticons, symbol', 'F0 9F 98 80', 'D83D DE00', '\\u{1F600}', 'invisible format character'], then: { action: 'Copy UTF-8', copies: 'F0 9F 98 80' } },
  { name: 'combining mark and space', item: 0, type: 'a\u0301 ', rows: 3, shows: ['◌\u0301', 'Combining Diacritical Marks, combining mark', 'Basic Latin, space'] },
  { name: 'half a pair', item: 0, type: '\ud83d', rows: 1, shows: ['half of a surrogate pair', 'U+D83D'], hides: 'UTF-8' },
  { name: 'other scripts', item: 0, type: 'ਕមሀ', rows: 3, shows: ['Gurmukhi, letter', 'Khmer, letter', 'Ethiopic, letter'] },
  { item: 0, type: '#', shows: ['# \\#', 'Basic Latin, punctuation'] },
  { query: 'U+20AC', first: '€', shows: 'Currency Symbols, currency symbol', then: { pick: 0, copies: '€' } },
  { query: 'u+10ffff', rows: 1 },
  { query: 'U+110000', rows: 0 },
  { query: 'U+', rows: 0 },
])()
