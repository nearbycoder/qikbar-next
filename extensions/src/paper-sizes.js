const MM = 25.4
/** Each ISO size is the one before folded in half, rounded down to whole millimeters. */
function iso(letter, w, h) {
  return Array.from({ length: 11 }, (_, n) => {
    const row = [letter + n, w, h]
    ;[w, h] = [Math.floor(h / 2), w]
    return row
  })
}
const USES = { A3: 'posters, drawings', A4: 'letters, printers', A5: 'notebooks', A6: 'postcards', A7: 'small cards', B5: 'books', C4: 'envelope for A4', C5: 'envelope for A4 folded once', C6: 'envelope for A4 folded twice', Letter: 'US letters, printers' }
const inch = (name, w, h) => [name, w * MM, h * MM, true]

const sizes = () => [
  ...iso('A', 841, 1189),
  inch('Letter', 8.5, 11),
  inch('Legal', 8.5, 14),
  inch('Tabloid, Ledger', 11, 17),
  inch('Executive', 7.25, 10.5),
  inch('Half Letter', 5.5, 8.5),
  ...iso('B', 1000, 1414),
  ...iso('C', 917, 1297),
  ['DL envelope', 110, 220],
  inch('US envelope no. 10', 4.125, 9.5),
  ['Business card, Europe', 55, 85],
  inch('Business card, US', 2, 3.5),
  inch('Photo 4 × 6', 4, 6),
  inch('Photo 5 × 7', 5, 7),
  inch('Photo 8 × 10', 8, 10),
]
const text = (digits, ...n) => n.map((v) => +v.toFixed(digits)).join(' × ')

function row([title, w, h, us]) {
  const mm = `${text(1, w, h)} mm`
  const inches = `${text(us ? 3 : 2, w / MM, h / MM)} in`
  const values = { Millimeters: mm, Inches: inches, 'Points (PDF)': text(0, (w / MM) * 72, (h / MM) * 72), 'Pixels at 96 dpi': text(0, (w / MM) * 96, (h / MM) * 96), 'Pixels at 150 dpi': text(0, (w / MM) * 150, (h / MM) * 150), 'Pixels at 300 dpi': text(0, (w / MM) * 300, (h / MM) * 300), CSS: `@page { size: ${mm.replace(' ×', 'mm').replace(' mm', 'mm')}; }` }
  return {
    title,
    subtitle: USES[title],
    hint: us ? inches : mm,
    copy: us ? inches : mm,
    keywords: ['paper'],
    icon: 'file',
    actions: [{ title: 'Show All Units', icon: 'ruler', run: () => ({ title, list: Object.entries(values).map(([hint, v]) => ({ id: hint, title: v, hint, copy: v })) }) }],
  }
}

export default {
  id: 'paper-sizes',
  title: 'Paper Sizes',
  about: 'Sizes of A4, Letter, envelopes, cards and photos in mm, inches and pixels.',
  icon: 'printer',
  tags: ['Design'],
  items: [
    {
      title: 'Paper Sizes',
      keywords: ['a4', 'a5', 'a3', 'letter', 'legal', 'din', 'iso 216', 'envelope', 'business card', 'print'],
      run: () => ({ title: 'Paper Sizes', placeholder: 'A4, Letter, envelope', empty: 'No such paper size', list: sizes().map(row) }),
    },
  ],
}

export const demo = 'paper sizes'
export const tests = [
  { item: 0, rows: 45, first: 'A0', check: ({ rows }) => ['A5148 × 210 mm', 'A1026 × 37 mm', 'B4250 × 353 mm', 'B1031 × 44 mm', 'C5162 × 229 mm', 'C1028 × 40 mm'].every((want) => rows.some((r) => r.title + r.hint === want)) },
  { item: 0, type: 'a4', then: [{ pick: 'A4', copies: '210 × 297 mm' }] },
  { item: 0, select: 'A4', then: [{ select: 'A4', action: 'All Units', rows: 7, shows: ['8.27 × 11.69 in', '595 × 842', '794 × 1123', '1240 × 1754', '2480 × 3508', '@page { size: 210mm 297mm; }'] }] },
  { item: 0, select: 'Letter', then: { select: 'Letter', action: 'All Units', shows: ['215.9 × 279.4 mm', '612 × 792', '2550 × 3300', '@page { size: 215.9mm 279.4mm; }'] } },
  { item: 0, type: 'no. 10', shows: '4.125 × 9.5 in' },
  { item: 0, type: 'papyrus', rows: 0, shows: 'No such paper size' },
]
