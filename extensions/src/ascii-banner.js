const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?:-+=/&'()_#"
// Five rows for each character. A base 32 digit is one row of five dots, from left to right.
const DOTS = 'ciuiisisisegggesiiisugsguugsggegmieiiuiis888s622icikokigggguhrlhhhpljhciiicsisggciimesiskiegc2sv4444iiiichhha4hhlrhha4ahha444v248vcmqic8o88ss2cgus2c2siiu22ugs2scgsicu2488ciciccie2c0000g0008gggg0gs2c080g0g000s0008s800s0s02448g8k8ldgg0008ggg8g888g0000uavava'

/** The dots of a text as five rows of true and false. */
function draw(text) {
  const rows = [[], [], [], [], []]
  for (const c of text.normalize('NFD').toUpperCase()) {
    const at = CHARS.indexOf(c)
    if (at < 0 && c !== ' ') continue
    const glyph = rows.map((_, y) => (at < 0 ? 0 : parseInt(DOTS[at * 5 + y], 32)))
    const all = glyph.reduce((a, b) => a | b)
    // As wide as its last dot, and one empty column.
    for (let x = 16; x && (at < 0 ? x > 4 : all & (x * 2 - 1)); x >>= 1) rows.forEach((row, y) => row.push(glyph[y] & x ? c : ''))
    rows.forEach((row) => row.push(''))
  }
  return rows
}

const fill = (dot, gap = ' ') => (rows) => rows.map((row) => row.map((c) => (c ? (dot || c) : gap)).join(''))
const STYLES = {
  Hashes: fill('#'),
  Blocks: fill('█'),
  'Wide blocks': fill('██', '  '),
  Stars: fill('*'),
  'Its own letters': fill(''),
  // Two rows of dots share one line of text.
  Compact: (rows) => [0, 2, 4].map((y) => rows[y].map((c, x) => ' ▀▄█'[(c ? 1 : 0) + (rows[y + 1]?.[x] ? 2 : 0)]).join('')),
}

export default {
  id: 'ascii-banner',
  title: 'ASCII Banner',
  about: 'Write a word in large letters for a terminal, README or code comment.',
  icon: 'terminal',
  tags: ['Text'],
  items: [
    {
      title: 'Make an ASCII Banner',
      keywords: ['figlet', 'large letters', 'big text', 'ascii art', 'heading', 'readme'],
      run: ({ selection }) => ({
        title: 'ASCII Banner',
        placeholder: 'Type a short text',
        empty: 'Type a word in A to Z, digits or simple punctuation',
        query: selection.trim().slice(0, 40),
        split: true,
        wait: 0,
        list(query) {
          const rows = draw(query.trim().slice(0, 60))
          if (!rows[0].length) return []
          return Object.entries(STYLES).map(([title, style]) => {
            const copy = style(rows).map((l) => l.trimEnd()).join('\n')
            return { title, icon: 'text', detail: '``````\n' + copy + '\n``````', copy }
          })
        },
      }),
    },
  ],
}

export const demo = 'ascii banner'
export const tests = /* @__PURE__ */ (() => [
  { item: 0, rows: 0, shows: 'Type a word' },
  {
    item: 0,
    type: 'Hi 4!',
    rows: 6,
    shows: '#  # ###    #  # #\n#  #  #     #  # #\n####  #     #### #\n#  #  #        #\n#  # ###       # #',
    then: [{ pick: 'own letters', copies: 'H  H III    4  4 !\nH  H  I     4  4 !\nHHHH  I     4444 !\nH  H  I        4\nH  H III       4 !' }],
  },
  { item: 0, type: 'T.', then: { pick: 'Compact', copies: '▀▀█▀▀\n  █\n  ▀   ▀' } },
  { name: 'accents and unknown characters', item: 0, type: 'é漢', then: { pick: 'Hashes', copies: '####\n#\n###\n#\n####' } },
  { item: 0, type: 'L', then: { pick: 'Wide', copies: '██\n██\n██\n██\n████████' } },
  { item: 0, type: '漢字', rows: 0 },
  { item: 0, type: 'Hello', rows: 6, shows: 'Its own letters', preview: true },
])()
