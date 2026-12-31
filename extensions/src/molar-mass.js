// Standard atomic weights (CIAAW, abridged), and mass numbers for elements that have none.
const MASS = Object.fromEntries(
  'H1.008He4.0026Li6.94Be9.0122B10.81C12.011N14.007O15.999F18.998Ne20.18Na22.99Mg24.305Al26.982Si28.085P30.974S32.06Cl35.45Ar39.95K39.098Ca40.078Sc44.956Ti47.867V50.942Cr51.996Mn54.938Fe55.845Co58.933Ni58.693Cu63.546Zn65.38Ga69.723Ge72.63As74.922Se78.971Br79.904Kr83.798Rb85.468Sr87.62Y88.906Zr91.222Nb92.906Mo95.95Tc97Ru101.07Rh102.91Pd106.42Ag107.87Cd112.41In114.82Sn118.71Sb121.76Te127.6I126.9Xe131.29Cs132.91Ba137.33La138.91Ce140.12Pr140.91Nd144.24Pm145Sm150.36Eu151.96Gd157.25Tb158.93Dy162.5Ho164.93Er167.26Tm168.93Yb173.05Lu174.97Hf178.49Ta180.95W183.84Re186.21Os190.23Ir192.22Pt195.08Au196.97Hg200.59Tl204.38Pb207.2Bi208.98Po209At210Rn222Fr223Ra226Ac227Th232.04Pa231.04U238.03Np237Pu244Am243Cm247Bk247Cf251Es252'
    .match(/[A-Z][a-z]?[\d.]+/g)
    .map((x) => [x.match(/\D+/)[0], +x.match(/[\d.]+/)[0]]),
)

/** Atoms in a formula: `Ca(OH)2`, `CuSO4·5H2O`. */
function atoms(formula) {
  const total = {}
  // The digit of Fe3+ is its charge, but SO42- could be read in two ways.
  if (/\d\d[+-]$/.test(formula) && !/\^/.test(formula)) throw new Error('Put ^ before the charge, as in SO4^2-')
  for (const part of formula.replace(/(\^\d*)?[+-]$|(?<=^[A-Z][a-z]?)\d\+$/, '').split(/[·.*•]/)) {
    const [, times, rest] = part.match(/^(\d*)(.*)$/)
    const stack = [{}]
    const add = (to, from, n) => Object.entries(from).forEach(([k, v]) => (to[k] = (to[k] ?? 0) + v * n))
    const read = rest.replace(/([A-Z][a-z]?)(\d*)|([([])|[)\]](\d*)/g, (_, symbol, n, open, m) => {
      if (symbol) {
        if (!MASS[symbol]) throw new Error(`There is no atomic mass for ${symbol}`)
        if (n === '0') throw new Error('A formula can’t have 0 of an element')
        add(stack.at(-1), { [symbol]: 1 }, +(n || 1))
      } else if (open) stack.push({})
      else if (stack.length > 1) add(stack.at(-2), stack.pop(), +(m || 1))
      else throw new Error('A bracket is closed but not opened')
      return ''
    })
    if (read || !rest || stack.length > 1) throw new Error('Write a formula such as H2O or Ca(OH)2, with capital letters')
    add(total, stack[0], +(times || 1))
  }
  return total
}

const SCALE = { mg: 1e-3, g: 1, kg: 1e3, mmol: 1e-3, mol: 1 }

function rows(query) {
  if (!query.trim()) return []
  const amount = query.match(/(?:^|\s)(\d*\.?\d+) ?(m?mol|[mk]?g)(?=\s|$)/)
  const formula = query.replace(amount?.[0], '').replace(/\s/g, '').replace(/[₀-₉]/g, (d) => d.charCodeAt() - 8320)
  const all = Object.entries(atoms(formula))
  const mass = all.reduce((sum, [k, n]) => sum + MASS[k] * n, 0)
  const row = (title, hint, subtitle) => ({ id: title + hint, title, hint, subtitle, icon: 'flask', copy: title })
  const out = [row(`${+mass.toFixed(3)} g/mol`, 'Molar mass')]
  if (amount) {
    const [, n, unit] = amount
    const v = n * SCALE[unit]
    const sig = (x) => +x.toPrecision(4)
    out.unshift(/mol/.test(unit) ? row(`${sig(v * mass)} g`, `${n} ${unit}`) : row(`${sig(v / mass)} mol`, `${n} ${unit}`))
  }
  return [...out, ...all.map(([k, n]) => row(`${k} ${((100 * MASS[k] * n) / mass).toFixed(2)}%`, 'By mass', `${n} × ${MASS[k]}`))]
}

export default {
  id: 'molar-mass',
  title: 'Molar Mass',
  about: 'Molar mass and composition of a formula, and grams to moles.',
  icon: 'flask',
  tags: ['Science'],
  items: [
    {
      title: 'Molar Mass',
      keywords: ['molecular weight', 'formula', 'chemistry', 'grams to moles', 'mol', 'stoichiometry', 'compound'],
      run: () => ({ title: 'Molar Mass', placeholder: 'H2O, Ca(OH)2 or 5 g NaCl', empty: 'Type a formula. Add an amount to convert it: 5 g NaCl, or 0.1 mol NaCl.', wait: 0, list: rows }),
    },
  ],
  sources: [{ title: 'Molar Mass', match: /^([Mm]olar mass|[Mm]olecular weight)( of)? [A-Z([]\S*$/, top: true, search: (query) => rows(query.replace(/^.* /, '')) }],
}

export const demo = 'molar mass of C6H12O6'
export const tests = [
  { query: 'molar mass of C6H12O6', first: '180.156 g/mol', rows: 4, shows: ['C 40.00%', 'O 53.28%', '6 × 12.011'], then: { pick: 0, copies: '180.156 g/mol' } },
  { item: 0, type: 'H2O', first: '18.015 g/mol', shows: ['H 11.19%', 'O 88.81%'] },
  { item: 0, type: 'Ca(OH)2', first: '74.092 g/mol' },
  { item: 0, type: 'CuSO4·5H2O', first: '249.677 g/mol' },
  { item: 0, type: 'K4[Fe(CN)6]', first: '368.345 g/mol' },
  { item: 0, type: 'SO4^2-', first: '96.056 g/mol' },
  { item: 0, type: '5 g NaCl', first: '0.08556 mol', shows: '58.44 g/mol' },
  { item: 0, type: 'NaCl 250 mmol', first: '14.61 g' },
  { item: 0, type: 'h2o', fails: 'with capital letters' },
  { item: 0, type: 'Ca(OH', fails: 'Write a formula' },
  { item: 0, type: 'CaO)2H', fails: 'not opened' },
  { item: 0, type: 'Xx2', fails: 'no atomic mass for Xx' },
  { item: 0, type: 'H0', fails: '0 of an element' },
  { item: 0, type: 'Fe3+', first: '55.845 g/mol' },
  { item: 0, type: 'SO42-', fails: 'as in SO4^2-' },
  { item: 0, type: 'NH4+', first: '18.039 g/mol' },
  { item: 0, type: 'H₂SO₄', first: '98.072 g/mol' },
  { item: 0, rows: 0, shows: 'Type a formula' },
  { query: 'molar mass', rows: 0 },
]
