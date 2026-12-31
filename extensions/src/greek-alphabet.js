// Name and what the letters often stand for.
const LETTERS =
  'Alpha:angle, significance|Beta:angle, slope|Gamma:Lorentz factor|Delta:small change; Δ difference|Epsilon:tiny number|Zeta:damping ratio|Eta:efficiency, learning rate|Theta:angle, temperature|Iota:|Kappa:curvature|Lambda:wavelength, eigenvalue|Mu:mean, micro, friction|Nu:frequency|Xi:random variable|Omicron:|Pi:3.14159…; Π product|Rho:density, correlation|Sigma:standard deviation; Σ sum; ς at the end of a word|Tau:torque, time constant|Upsilon:|Phi:golden ratio, angle; Φ flux|Chi:chi-squared test|Psi:wave function|Omega:angular frequency; Ω ohm'.split('|')

const rows = LETTERS.map((line, i) => {
  const [title, use] = line.split(':')
  // Between rho and sigma is the sigma that ends a word.
  const small = String.fromCharCode(945 + i + (i > 16))
  const large = small.toUpperCase()
  // LaTeX has no \omicron, because it looks like an o.
  const copy = (name, text) => ({ title: `Copy ${name}`, icon: 'copy', run: () => ({ copy: text }) })
  return {
    title,
    icon: small,
    subtitle: use,
    hint: `${large} ${small}`,
    keywords: [small, large],
    copy: small,
    actions: [
      copy(large, large),
      copy('LaTeX', title === 'Omicron' ? 'o' : '\\' + title.toLowerCase()),
    ],
  }
})

export default {
  id: 'greek-alphabet',
  title: 'Greek Alphabet',
  about: 'Copy Greek letters by name, also as LaTeX, and see what they stand for.',
  icon: 'language',
  tags: ['Language'],
  items: [
    {
      title: 'Greek Alphabet',
      keywords: ['letters', 'alpha', 'beta', 'lambda', 'sigma', 'omega', 'symbol'],
      run: () => ({ title: 'Greek Alphabet', placeholder: 'Name, letter or use', empty: 'No Greek letter by that name', list: rows }),
    },
  ],
}

export const demo = 'greek alphabet'
export const tests = [
  { item: 0, rows: 24, first: 'Alpha', shows: ['Σ σ', 'Ω ω', 'Τ τ', 'Ρ ρ'] },
  { item: 0, type: 'lambda', rows: 1, then: [{ enter: true, copies: 'λ' }] },
  { item: 0, type: 'wavelength', rows: 1, action: 'LaTeX', copies: '\\lambda' },
  { item: 0, select: 'Sigma', action: 'Copy Σ', copies: 'Σ' },
  { item: 0, type: 'yod', rows: 0, shows: 'No Greek letter' },
]
