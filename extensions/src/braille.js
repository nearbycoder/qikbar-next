// Unified English Braille, uncontracted: one cell for each letter. A cell is written as its dots.
const LETTERS = '1 12 14 145 15 124 1245 125 24 245 13 123 134 1345 135 1234 12345 1235 234 2345 136 1236 2456 1346 13456 1356'.split(' ')
const MARKS = { ',': '2', ';': '23', ':': '25', '.': '256', '!': '235', '?': '236', "'": '3', '-': '36' }
const [CAPITAL, NUMBER, LETTER] = ['6', '3456', '56'].map(cell)

/** Dot n is bit n - 1 of the character. */
function cell(dots) {
  return String.fromCharCode([...dots].reduce((sum, d) => sum + 2 ** (d - 1), 0x2800))
}

const CELLS = Object.fromEntries([...LETTERS.map((dots, i) => [String.fromCharCode(97 + i), cell(dots)]), ...Object.entries(MARKS).map(([c, dots]) => [c, cell(dots)]), [' ', '⠀']])
const BACK = Object.fromEntries(Object.entries(CELLS).map(([c, b]) => [b, c]))

function braille(text) {
  let number = false
  return text
    .replace(/’/g, "'")
    // Digits are the letters a to j after a number sign. A letter a to j right after them needs a letter sign.
    .replace(/\.?\d([\d.,]*\d)?|[A-Z]{2,}(?![a-z])|[^]/g, (part) => {
      if (/\d/.test(part)) {
        number = true
        return NUMBER + part.replace(/./g, (c) => CELLS['jabcdefghi'[c] ?? c])
      }
      const sign = number && /^[a-j]/.test(part) ? LETTER : ''
      number = false
      const capitals = /^[A-Z]/.test(part) ? CAPITAL.repeat(part[1] ? 2 : 1) : ''
      return sign + capitals + [...part.toLowerCase()].map((c) => CELLS[c] ?? c).join('')
    })
}

function print(text) {
  let mode = ''
  return [...text].map((b) => {
    const c = BACK[b] ?? b
    if (b === NUMBER || b === CAPITAL) {
      mode = b === CAPITAL && mode[0] === CAPITAL ? CAPITAL + CAPITAL : b
      return ''
    }
    if (b === LETTER) return (mode = '')
    if (mode === NUMBER) {
      if (/[a-j]/.test(c)) return String(('abcdefghij'.indexOf(c) + 1) % 10)
      if (!/[.,]/.test(c)) mode = ''
    }
    const out = mode[0] === CAPITAL ? c.toUpperCase() : c
    if (mode === CAPITAL || c === ' ') mode = ''
    return out
  }).join('')
}

function list(query) {
  const text = query.trim()
  if (!text) return Object.entries(CELLS).filter(([c]) => c !== ' ').map(([c, b], i) => ({ title: `${b}  ${c}`, hint: `dots ${[...LETTERS, ...Object.values(MARKS)][i]}`, icon: 'grid', copy: b }))
  const [hint, title] = /[⠀-⣿]/.test(text) ? ['Text', print(text)] : ['Braille', braille(text)]
  return [{ id: 'all', title: title.slice(0, 300), hint, icon: 'grid', copy: title }]
}

export default {
  id: 'braille',
  title: 'Braille',
  about: 'Turn text into braille letter by letter, and braille back into text.',
  icon: 'grid',
  tags: ['Language'],
  items: [
    {
      title: 'Braille',
      keywords: ['blind', 'dots', 'alphabet', 'translate', 'tactile', 'ueb'],
      run: () => ({ title: 'Braille', placeholder: 'Type or paste text or braille', empty: 'Type some text', wait: 0, list }),
    },
  ],
}

export const demo = 'braille'
export const tests = [
  { item: 0, rows: 34, shows: ['⠁  a', '⠺  w', 'dots 2456', '⠦  ?'] },
  { item: 0, type: 'braille', first: '⠃⠗⠁⠊⠇⠇⠑', then: { enter: true, copies: '⠃⠗⠁⠊⠇⠇⠑' } },
  { item: 0, type: 'Hi, UN!', first: '⠠⠓⠊⠂⠀⠠⠠⠥⠝⠖' },
  { item: 0, type: '2026', first: '⠼⠃⠚⠃⠋' },
  { item: 0, type: '3.14 4b 5x', first: '⠼⠉⠲⠁⠙⠀⠼⠙⠰⠃⠀⠼⠑⠭' },
  { item: 0, type: '⠠⠓⠊⠂⠀⠠⠠⠥⠝⠖', first: 'Hi, UN!' },
  { item: 0, type: '⠼⠉⠲⠁⠙⠀⠼⠙⠰⠃⠀⠼⠑⠭', first: '3.14 4b 5x' },
  { item: 0, type: 'Good morning', first: '⠠⠛⠕⠕⠙⠀⠍⠕⠗⠝⠊⠝⠛', preview: true },
]
