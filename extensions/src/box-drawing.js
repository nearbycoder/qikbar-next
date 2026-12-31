// Corners from top left, clockwise, then the sides: top, right, bottom, left.
const STYLES = { Rounded: '╭╮╯╰─│─│', Light: '┌┐┘└─│─│', Heavy: '┏┓┛┗━┃━┃', Double: '╔╗╝╚═║═║', 'Plain ASCII': '++++-|-|', Shadow: '┌┐█└─█▄│' }

const WIDE = /[\u1100-\u115f\u2e80-\u303e\u3041-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]|\p{Emoji_Presentation}/u
/** Columns in a terminal: Asian characters and emoji take two. */
const width = (text) => [...new Intl.Segmenter().segment(text)].reduce((n, s) => n + (WIDE.test(s.segment) || s.segment.includes('\ufe0f') ? 2 : 1), 0)

function boxes(text, center) {
  const lines = text.replaceAll('\t', '    ').split(/\r?\n/).map((l) => l.trimEnd())
  while (lines.length > 1 && !lines.at(-1)) lines.pop()
  const size = Math.max(...lines.map(width))
  const filled = lines.map((l) => {
    const free = size - width(l)
    const left = center ? free >> 1 : 0
    return ' ' + ' '.repeat(left) + l + ' '.repeat(free - left) + ' '
  })
  const found = Object.entries(STYLES).map(([title, style]) => {
    const [tl, tr, br, bl, top, right, bottom, left] = style
    return [title, [tl + top.repeat(size + 2) + tr, ...filled.map((l) => left + l + right), bl + bottom.repeat(size + 2) + br]]
  })
  const stars = '*'.repeat(size + 3)
  found.push(['Code comment', ['/' + stars + '*', ...filled.map((l) => ' *' + l + '*'), ' ' + stars + '/']])
  return found.map(([title, rows]) => {
    const copy = rows.join('\n')
    return { title, icon: 'grid', detail: '``````\n' + copy + '\n``````', copy }
  })
}

export default {
  id: 'box-drawing',
  title: 'Text Box',
  about: 'Draw a box around text for a terminal, comment or README.',
  icon: 'grid',
  tags: ['Text'],
  items: [
    {
      title: 'Draw a Box Around Text',
      keywords: ['ascii', 'border', 'frame', 'box drawing', 'comment', 'banner', 'terminal'],
      run: ({ selection }) => ({
        title: 'Text Box',
        button: 'Draw Box',
        form: [
          { name: 'text', label: 'Text', type: 'textarea', value: selection },
          { name: 'center', label: 'Center the lines', type: 'checkbox' },
        ],
        submit: ({ text, center }) => ({ title: 'Styles', placeholder: 'Choose a style', split: true, list: boxes(text, center) }),
      }),
    },
  ],
}

export const demo = 'text box'
const draws = (pick, values, copies) => ({ name: pick, item: 0, submit: values, then: { pick, copies } })
export const tests = /* @__PURE__ */ (() => [
  draws('Rounded', { text: 'Release 2.0\nShips Friday\n\n' }, '╭──────────────╮\n│ Release 2.0  │\n│ Ships Friday │\n╰──────────────╯'),
  draws('ASCII', { text: 'a\n\nbcd', center: true }, '+-----+\n|  a  |\n|     |\n| bcd |\n+-----+'),
  draws('Shadow', { text: 'ab' }, '┌────┐\n│ ab █\n└▄▄▄▄█'),
  draws('comment', { text: 'Setup' }, '/*********\n * Setup *\n ********/'),
  draws('Light', { text: '日本 👍\nx' }, '┌─────────┐\n│ 日本 👍 │\n│ x       │\n└─────────┘'),
  { selection: 'picked', item: 0, submit: {}, rows: 7, shows: '│ picked │' },
  { item: 0, submit: {}, shows: 'Required' },
])()
