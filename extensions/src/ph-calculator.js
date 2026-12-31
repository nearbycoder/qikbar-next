const molar = (p) => (10 ** -p).toExponential(2).replace(/e(.+)/, (_, n) => ` × 10${[...String(+n)].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c] ?? '⁻').join('')} mol/L`)

function rows(query) {
  const [, name = '', number] = query.trim().match(/^\[?(ph|poh|h|oh)?\s*[+⁺⁻−-]?\]?\s*[=:]?\s*(-?\d*\.?\d+(?:e-?\d+)?)$/i) ?? []
  if (!number) return []
  const kind = name.toLowerCase()
  // A bare 1e-5 is a concentration, a bare 5 is a pH.
  const amount = kind[0] !== 'p' && (kind || /e/i.test(number))
  if (amount && !(number > 0)) throw new Error('A concentration must be above zero')
  const p = amount ? -Math.log10(number) : +number
  const pH = kind.endsWith('oh') ? 14 - p : p
  if (!(pH >= -2 && pH <= 16)) throw new Error('In water, pH runs from about -2 to 16')
  const what = Math.abs(pH - 7) < 0.005 ? 'Neutral' : `${Math.abs(pH - 7) > 4 ? 'Strongly' : 'Weakly'} ${pH < 7 ? 'acidic' : 'basic'}`
  const row = (hint, title, subtitle) => ({ id: hint, title, subtitle, hint, icon: 'flask', copy: title })
  const all = [row('pH', String(+pH.toFixed(2)), what), row('Hydrogen ions, [H⁺]', molar(pH)), row('Hydroxide ions, [OH⁻]', molar(14 - pH)), row('pOH', String(+(14 - pH).toFixed(2)))]
  // What was typed is known already, so it goes last.
  const [typed] = all.splice(kind === 'poh' ? 3 : !amount ? 0 : kind === 'oh' ? 2 : 1, 1)
  return [...all, typed]
}

export default {
  id: 'ph-calculator',
  title: 'pH Calculator',
  about: 'Convert between pH, pOH and ion concentrations in water at 25 °C.',
  icon: 'flask',
  tags: ['Science'],
  items: [
    {
      title: 'pH Calculator',
      keywords: ['poh', 'acid', 'base', 'hydrogen', 'concentration'],
      run: () => ({ title: 'pH Calculator', placeholder: 'pH 4.5, or H 3e-5', empty: 'Type pH 4.5, pOH 3, or a concentration in mol/L: H 3e-5 or OH 0.01', wait: 0, list: rows }),
    },
  ],
  sources: [{ title: 'pH', match: /^po?h ?=? ?-?\d*\.?\d+$/i, top: true, search: rows }],
}

export const demo = 'ph 4.5'
export const tests = [
  { query: 'ph 4.5', rows: 4, first: '3.16 × 10⁻⁵ mol/L', shows: ['4.5', 'Weakly acidic', '9.5', '3.16 × 10⁻⁵ mol/L', '3.16 × 10⁻¹⁰ mol/L'], then: { pick: 0, copies: '3.16 × 10⁻⁵ mol/L' } },
  { query: 'pOH 2', first: '12', shows: 'Strongly basic' },
  { item: 0, type: 'H+ 1e-3', first: '3' },
  { item: 0, type: '[OH-] = 0.01', first: '12' },
  { item: 0, type: '2e-7', first: '6.7' },
  { item: 0, type: '7', shows: ['Neutral', '1.00 × 10⁻⁷ mol/L'] },
  { item: 0, type: 'ph 40', fails: 'from about -2 to 16' },
  { item: 0, type: 'h 0', fails: 'above zero' },
  { item: 0, type: 'sour', rows: 0, shows: 'Type pH 4.5' },
  { query: 'php 8', rows: 0 },
]
