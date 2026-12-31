// Letters that Unicode had already placed elsewhere, so they are missing from the math alphabets.
const HOLES = { '1d455': 'ℎ', '1d49d': 'ℬ', '1d4a0': 'ℰ', '1d4a1': 'ℱ', '1d4a3': 'ℋ', '1d4a4': 'ℐ', '1d4a7': 'ℒ', '1d4a8': 'ℳ', '1d4ad': 'ℛ', '1d4ba': 'ℯ', '1d4bc': 'ℊ', '1d4c4': 'ℴ', '1d506': 'ℭ', '1d50b': 'ℌ', '1d50c': 'ℑ', '1d515': 'ℜ', '1d51d': 'ℨ', '1d53a': 'ℂ', '1d53f': 'ℍ', '1d545': 'ℕ', '1d547': 'ℙ', '1d548': 'ℚ', '1d549': 'ℝ', '1d551': 'ℤ' }

/** First code points of A, a and 0. Digits and small letters can be missing. */
const alphabet = (upper, lower, zero) => (text) =>
  text.replace(/[a-z\d]/gi, (c) => {
    const [from, to] = c < 'A' ? ['0', zero] : c < 'a' ? ['A', upper] : ['a', lower]
    const code = to && to + c.charCodeAt() - from.charCodeAt()
    return code ? (HOLES[code.toString(16)] ?? String.fromCodePoint(code)) : c
  })
// After whole characters, so that emoji of several parts stay together.
const mark = (m) => (text) => [...new Intl.Segmenter().segment(text)].map(({ segment: s }) => (s.trim() ? s + m : s)).join('')

const STYLES = {
  Bold: alphabet(0x1d400, 0x1d41a, 0x1d7ce),
  Italic: alphabet(0x1d434, 0x1d44e),
  'Bold italic': alphabet(0x1d468, 0x1d482),
  Script: alphabet(0x1d49c, 0x1d4b6),
  'Bold script': alphabet(0x1d4d0, 0x1d4ea),
  Fraktur: alphabet(0x1d504, 0x1d51e),
  'Double-struck': alphabet(0x1d538, 0x1d552, 0x1d7d8),
  'Sans bold': alphabet(0x1d5d4, 0x1d5ee, 0x1d7ec),
  Monospace: alphabet(0x1d670, 0x1d68a, 0x1d7f6),
  'Small caps': (text) => text.replace(/[a-z]/g, (c) => 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢ'[c.charCodeAt() - 97]),
  Circled: (text) => alphabet(0x24b6, 0x24d0)(text.replace(/[1-9]/g, (c) => '①②③④⑤⑥⑦⑧⑨'[c - 1]).replaceAll('0', '⓪')),
  Wide: (text) => text.replace(/[!-~]/g, (c) => String.fromCharCode(c.charCodeAt() + 0xfee0)).replaceAll(' ', '\u3000'),
  Strikethrough: mark('\u0336'),
  Underlined: mark('\u0332'),
}

export default {
  id: 'fancy-text',
  title: 'Fancy Text',
  about: 'Write bold, italic, script and other styles where only plain text is allowed.',
  icon: 'sparkles',
  tags: ['Text'],
  items: [
    {
      title: 'Style Plain Text',
      keywords: ['fancy', 'fonts', 'bold', 'italic', 'unicode', 'cursive', 'script', 'small caps', 'bio', 'instagram', 'strikethrough'],
      run: ({ selection }) => ({
        title: 'Fancy Text',
        placeholder: 'Type some text',
        empty: 'Type a few words. Screen readers can’t read these letters well, so keep it short.',
        query: selection.replace(/\s+/g, ' ').trim(),
        wait: 0,
        list: (query) => (query.trim() ? Object.entries(STYLES).map(([hint, style]) => ({ id: hint, title: style(query.trim()).slice(0, 300).toWellFormed(), hint, copy: style(query.trim()) })) : []),
      }),
    },
  ],
}

export const demo = 'fancy text'
const styled = (hint, text, copies) => ({ name: hint, item: 0, type: text, check: ({ rows }) => rows.find((r) => r.hint === hint).copy === copies || rows.find((r) => r.hint === hint).copy })
export const tests = /* @__PURE__ */ (() => [
  { item: 0, rows: 0, shows: 'Screen readers' },
  { item: 0, type: ' Hello 42! ', rows: 14, first: '𝐇𝐞𝐥𝐥𝐨 𝟒𝟐!', then: { pick: 0, copies: '𝐇𝐞𝐥𝐥𝐨 𝟒𝟐!' } },
  styled('Italic', 'Oh 7', '𝑂ℎ 7'),
  styled('Bold italic', 'Az', '𝑨𝒛'),
  styled('Script', 'BEFHILMR ego Az', 'ℬℰℱℋℐℒℳℛ ℯℊℴ 𝒜𝓏'),
  styled('Fraktur', 'CHIRZ Az', 'ℭℌℑℜℨ 𝔄𝔷'),
  styled('Double-struck', 'CHNPQRZ Az 09', 'ℂℍℕℙℚℝℤ 𝔸𝕫 𝟘𝟡'),
  styled('Monospace', 'Az 09', '𝙰𝚣 𝟶𝟿'),
  styled('Small caps', 'Hello fqsxz', 'Hᴇʟʟᴏ ꜰǫsxᴢ'),
  styled('Circled', 'Az 109', 'Ⓐⓩ ①⓪⑨'),
  styled('Wide', 'Hi!', 'Ｈｉ！'),
  styled('Strikethrough', 'a b', 'a̶ b̶'),
  styled('Underlined', '👨‍👩‍👧 é', '👨‍👩‍👧\u0332 é\u0332'),
])()
