const CONCENTRATION = { m: [1, 1], mm: [1, 1e-3], um: [1, 1e-6], µm: [1, 1e-6], μm: [1, 1e-6], nm: [1, 1e-9], '%': [2, 1], x: [3, 1], 'g/l': [4, 1], 'mg/ml': [4, 1], 'mg/l': [4, 1e-3], 'ng/ml': [4, 1e-6], 'ug/ml': [4, 1e-3], 'µg/ml': [4, 1e-3], '': [5, 1] }
const VOLUME = { l: 1, ml: 1e-3, '': 1e-3, ul: 1e-6, µl: 1e-6, μl: 1e-6 }

function read(text, units, message) {
  const [, number, unit] = text.trim().match(/^(\d*\.?\d+)\s*(\S*)$/) ?? []
  const u = units[unit?.toLowerCase()]
  if (!(number > 0) || !u) throw new Error(message)
  return [+number, u]
}

const volume = (l) => {
  const [size, unit] = l >= 1 ? [1, 'L'] : l >= 1e-3 ? [1e-3, 'mL'] : [1e-6, 'µL']
  return `${+(l / size).toPrecision(4)} ${unit}`
}

export default {
  id: 'dilution',
  title: 'Dilution',
  about: 'How much stock and how much solvent to mix, by C₁V₁ = C₂V₂.',
  icon: 'flask',
  tags: ['Science'],
  items: [
    {
      title: 'Dilution',
      keywords: ['c1v1', 'stock solution', 'concentration', 'molar', 'dilute', 'lab', 'chemistry', 'mix'],
      args: [
        { name: 'stock', placeholder: 'Stock, 5 M' },
        { name: 'target', placeholder: 'Wanted, 250 mM' },
        { name: 'volume', placeholder: 'Final, 500 mL' },
      ],
      run({ args }) {
        const help = 'Write concentrations as 5 M, 250 mM, 70%, 10x or 2 mg/mL'
        const [a, [kind, size]] = read(args.stock, CONCENTRATION, help)
        const [b, [other, scale]] = read(args.target, CONCENTRATION, help)
        const [v, litre] = read(args.volume, VOLUME, 'Write the final volume as 500 mL, 2 L or 50 µL')
        if (kind !== other) throw new Error('Give both concentrations in the same kind of unit')
        const share = (b * scale) / (a * size)
        if (share > 1) throw new Error('The stock must be stronger than what you want to make')
        const total = v * litre
        const row = (hint, title) => ({ id: hint, title, hint, icon: 'flask', copy: title })
        const list = [row('Stock to take', volume(total * share)), row('Solvent to add', volume(total * (1 - share))), row('Dilution factor', `${+(1 / share).toPrecision(4)}×`)]
        return { title: `${args.stock} to ${args.target}, ${args.volume}`, list }
      },
    },
  ],
}

export const demo = 'dilution'
const mix = (stock, target, volume) => ({ item: 0, args: { stock, target, volume } })
export const tests = [
  { ...mix('5 M', '250 mM', '500 mL'), first: '25 mL', shows: ['475 mL', '20×', '5 M to 250 mM, 500 mL'], then: { pick: 0, copies: '25 mL' } },
  { ...mix('70%', '10%', '2 L'), first: '285.7 mL', shows: ['1.714 L', '7×'] },
  { ...mix('10x', '1X', '50'), first: '5 mL', shows: '45 mL' },
  { ...mix('1 mg/mL', '5 ug/ml', '200 µL'), first: '1 µL', shows: '199 µL' },
  { ...mix('1 g/L', '20 mg/L', '1 L'), first: '20 mL', shows: ['980 mL', '50×'] },
  { ...mix('1 M', '1 M', '1 L'), first: '1 L', shows: '0 µL' },
  { ...mix('1 M', '10%', '1 L'), fails: 'same kind of unit' },
  { ...mix('1 M', '2 M', '1 L'), fails: 'stronger' },
  { ...mix('strong', '2 M', '1 L'), fails: 'Write concentrations as' },
  { ...mix('5 M', '2 M', 'a cup'), fails: 'Write the final volume' },
]
