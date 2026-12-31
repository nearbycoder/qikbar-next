const NAMES = {
  '00a0': 'No-break space', '00ad': 'Soft hyphen', '034f': 'Combining grapheme joiner', '180e': 'Mongolian vowel separator',
  '200b': 'Zero width space', '200c': 'Zero width non-joiner', '200d': 'Zero width joiner', '200e': 'Left-to-right mark', '200f': 'Right-to-left mark',
  2028: 'Line separator', 2029: 'Paragraph separator', '202f': 'Narrow no-break space', '205f': 'Medium mathematical space', 2060: 'Word joiner',
  3000: 'Ideographic space', 3164: 'Hangul filler', feff: 'Byte order mark',
}
const RANGES = [[0x2000, 0x200a, 'Wide or thin space'], [0x202a, 0x202e, 'Text direction control'], [0x2061, 0x2064, 'Invisible math operator'], [0x2066, 0x2069, 'Text direction isolate'], [0xe0000, 0xe007f, 'Hidden tag character'], [0xfe00, 0xfe0f, 'Variation selector'], [0xe0100, 0xe01ef, 'Variation selector']]

// A variation selector belongs after an emoji, a symbol or a Chinese character. Elsewhere it can carry hidden text.
// Joiners belong in emoji and in scripts such as Persian and Hindi, so they count only after Latin text.
const HIDDEN = /[\0-\x08\x0b\x0c\x0e-\x1f\x7f-\xa0\xad\u034f\u180e\u200b\u200e\u200f\u2000-\u200a\u2028-\u202f\u205f-\u2064\u2066-\u2069\u3000\u3164\ufeff]|(?<![^\0-\u024f])[\u200c\u200d]|(?<!\u{1f3f4}[\u{e0000}-\u{e007f}]*)[\u{e0000}-\u{e007f}]|(?<![\p{Emoji}\p{S}\p{Lo}])[\ufe00-\ufe0f\u{e0100}-\u{e01ef}]/gu

const hex = (c) => c.codePointAt(0).toString(16).padStart(4, '0')
const name = (c) => NAMES[hex(c)] ?? RANGES.find(([from, to]) => c.codePointAt(0) >= from && c.codePointAt(0) <= to)?.[2] ?? 'Control character'
/** Wide and thin spaces become plain ones, line separators new lines; the rest goes. */
const clean = (c) => (/[\u2028\u2029\x85]/.test(c) ? '\n' : /\s/.test(c) && c !== '\ufeff' ? ' ' : '')

function results({ text }) {
  const found = Map.groupBy(text.matchAll(HIDDEN), (m) => m[0])
  if (!found.size) return { toast: 'No invisible characters found' }
  const total = [...found.values()].reduce((n, l) => n + l.length, 0)
  return {
    title: 'Found',
    placeholder: 'Choose what to remove',
    list: [
      { title: `Remove All ${total} and Copy`, icon: 'sparkles', copy: text.replace(HIDDEN, clean) },
      ...[...found].map(([c, all]) => {
        const lines = text.slice(0, all[0].index).split('\n')
        return {
          id: hex(c),
          title: name(c),
          subtitle: `U+${hex(c).toUpperCase()}, first on line ${lines.length}, character ${lines.at(-1).length + 1}`,
          hint: `${all.length}×`,
          icon: 'eye-off',
          copy: text.replace(HIDDEN, (x) => (x === c ? clean(x) : x)),
        }
      }),
    ],
  }
}

export default {
  id: 'invisible-characters',
  title: 'Invisible Characters',
  about: 'Find and remove zero-width characters, odd spaces and hidden marks.',
  icon: 'eye-off',
  tags: ['Text'],
  items: [
    {
      title: 'Find Invisible Characters',
      keywords: ['zero width', 'hidden', 'non-breaking space', 'nbsp', 'whitespace', 'bom', 'clean', 'watermark', 'unicode'],
      run: ({ selection }) => ({
        title: 'Invisible Characters',
        button: 'Find',
        form: [{ name: 'text', label: 'Text', type: 'textarea', value: selection }],
        submit: results,
      }),
    },
  ],
}

export const demo = 'invisible characters'
const text = '\ufeffHe\u200bllo\u00a0wor\u200bld\nnext\u2009line\u0007'
export const tests = /* @__PURE__ */ (() => [
  {
    item: 0,
    submit: { text },
    rows: 6,
    shows: ['Remove All 6 and Copy', 'Zero width space', 'U+200B, first on line 1, character 4', '2×', 'No-break space', 'U+2009, first on line 2, character 5', 'Byte order mark', 'Control character'],
    then: { pick: 0, copies: 'Hello world\nnext line' },
  },
  { item: 0, submit: { text }, then: { pick: 'Zero width', copies: (t) => t === text.replaceAll('\u200b', '') } },
  { name: 'joiners in emoji, Persian and flags are fine', item: 0, submit: { text: '👨‍👩‍👧 می‌خواهم 🏴󠁧󠁢󠁳󠁣󠁴󠁿 ok' }, shows: 'No invisible characters', closed: true },
  { name: 'joiner in Latin text', item: 0, submit: { text: 'a\u200db' }, shows: 'Zero width joiner', then: { pick: 0, copies: 'ab' } },
  { name: 'hidden message', item: 0, submit: { text: 'a\u{e0041}' }, shows: ['Hidden tag character', 'U+E0041'] },
  { name: 'variation selectors', item: 0, submit: { text: '❤\ufe0f 1\ufe0f\u20e3 葛\u{e0100} a\u{e0101}\ufe01' }, rows: 3, then: { pick: 0, copies: '❤\ufe0f 1\ufe0f\u20e3 葛\u{e0100} a' } },
  { selection: 'x\u2028y', item: 0, submit: {}, then: { pick: 0, copies: 'x\ny' } },
])()
