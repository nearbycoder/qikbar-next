const NAMES = 'Black Red Green Yellow Blue Magenta Cyan White'.split(' ')
const STYLES = { 0: 'Reset', 1: 'Bold', 2: 'Dim', 3: 'Italic', 4: 'Underline', 5: 'Blink', 7: 'Swap colors', 8: 'Hidden', 9: 'Crossed out', 39: 'Default text color', 49: 'Default background' }
const LEVELS = [0, 95, 135, 175, 215, 255]

/** The usual (xterm) colors: 16 fixed ones, a 6 × 6 × 6 cube, then 24 grays. */
function rgb(n) {
  if (n === 7) return [229, 229, 229]
  if (n === 8) return [127, 127, 127]
  if (n === 4) return [0, 0, 238]
  if (n === 12) return [92, 92, 255]
  if (n < 16) return [1, 2, 4].map((bit) => (n & bit ? (n > 8 ? 255 : 205) : 0))
  if (n > 231) return [0, 0, 0].fill(8 + 10 * (n - 232))
  return [36, 6, 1].map((k) => LEVELS[Math.floor((n - 16) / k) % 6])
}

function row(code, title, section, color, words) {
  return { id: `${section}${code}`, title, subtitle: `ESC[${code}m`, section, keywords: [words ?? ''], hint: color && '#' + color.map((v) => v.toString(16).padStart(2, '0')).join(''), code, icon: color ? `<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="rgb(${color})" stroke="#8888"/></svg>` : 'text' }
}

export default {
  id: 'ansi-colors',
  title: 'ANSI Colors',
  about: 'Copy terminal escape codes for colors and styles, with a preview of each.',
  icon: 'terminal',
  tags: ['Developer'],
  prefs: [{ name: 'escape', label: 'Write the escape character as', type: 'select', value: '\\x1b', options: ['\\x1b', '\\033', '\\e', '\\u001b'], help: '\\x1b works in JavaScript, Python and C, \\e in Bash.' }],
  items: [
    {
      title: 'ANSI Color Codes',
      keywords: ['terminal', 'escape', 'shell', 'bold', '256 colors', 'console', 'sgr'],
      run({ prefs }) {
        const write = (code) => `${prefs.escape}[${code}m`
        const basic = (from, section, shift) => NAMES.map((n, i) => row(from + i, (shift ? 'Bright ' : '') + n, section, rgb(i + shift)))
        const rows = [
          ...basic(30, 'Text', 0),
          ...basic(90, 'Text', 8),
          ...basic(40, 'Background', 0),
          ...basic(100, 'Background', 8),
          ...Object.entries(STYLES).map(([code, name]) => row(code, name, 'Style')),
          ...Array.from({ length: 256 }, (_, n) => row(`38;5;${n}`, `Color ${n}`, '256 colors', rgb(n))),
        ]
        return {
          title: 'ANSI Colors',
          placeholder: 'Color, style or number',
          empty: 'No such color or style',
          list: rows.map(({ code, ...r }) => ({
            ...r,
            copy: write(code),
            actions: [{ title: 'Copy Around Text', icon: 'text', run: () => ({ copy: `${write(code)}text${write(0)}` }) }],
          })),
        }
      },
    },
  ],
}

export const demo = 'ansi color'
export const tests = [
  { item: 0, rows: 299, first: 'Black' },
  { item: 0, then: { pick: 'Red', copies: '\\x1b[31m' } },
  { item: 0, type: 'bright cyan background', rows: 1, shows: '#00ffff', then: { pick: 0, copies: '\\x1b[106m' } },
  { item: 0, type: 'bold', then: { action: 'Around', copies: '\\x1b[1mtext\\x1b[0m' } },
  { prefs: { escape: '\\033' }, item: 0, type: 'color 208', rows: 1, shows: '#ff8700', then: { pick: 0, copies: '\\033[38;5;208m' } },
  { item: 0, type: 'color 244', shows: '#808080' },
  { item: 0, type: 'turquoise', rows: 0, shows: 'No such color' },
]
