// The standard genetic code, with codons in the order T, C, A, G.
const CODE = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG'
const PAIR = { A: 'T', C: 'G', G: 'C', T: 'A', N: 'N' }

function rows(query) {
  const text = query.replace(/[\s\d]/g, '').toUpperCase()
  if (!text) return []
  const odd = text.match(/[^ACGTUN]/)
  if (odd) throw new Error(`${odd[0]} is not a base. Use A, C, G, T or U, and N for any.`)
  const dna = text.replaceAll('U', 'T')
  // Answer in RNA when that is what was typed.
  const as = (s) => (text.includes('U') ? s.replaceAll('T', 'U') : s)
  const other = dna.replace(/./g, (b) => PAIR[b])
  const back = (s) => [...s].reverse().join('')
  const protein = dna.replace(/..?.?/g, (c) => (c.length < 3 ? '' : c.includes('N') ? 'X' : CODE[[...c].reduce((sum, b) => sum * 4 + 'TCAG'.indexOf(b), 0)]))
  const gc = dna.replace(/[^GC]/g, '').length
  const at = dna.replace(/[^AT]/g, '').length
  const row = (hint, value) => ({ id: hint, title: value.length > 120 ? value.slice(0, 120) + '…' : value, hint, icon: 'text', copy: value })
  return [
    row('Reverse complement', as(back(other))),
    row('Complement', as(other)),
    row('Reverse', as(back(dna))),
    text.includes('U') ? row('DNA', dna) : row('RNA', dna.replaceAll('T', 'U')),
    ...(protein ? [row('Protein, first frame', protein)] : []),
    row('Length and GC', `${text.length} bases, ${((100 * gc) / (gc + at || 1)).toFixed(1)}% GC`),
    // Two rules of thumb: Wallace for short primers, and one that corrects for length.
    ...(text.length > 7 && text.length < 71 ? [row('Melting point, roughly', `${text.length < 14 ? 2 * at + 4 * gc : +(64.9 + (41 * (gc - 16.4)) / text.length).toFixed(1)} °C`)] : []),
  ]
}

export default {
  id: 'dna-tools',
  title: 'DNA Tools',
  about: 'Reverse complement, RNA, protein, GC content and melting point of a sequence.',
  icon: '🧬',
  tags: ['Science'],
  items: [
    {
      title: 'DNA Sequence Tools',
      keywords: ['reverse complement', 'rna', 'translate', 'protein', 'gc content', 'primer', 'codon', 'transcribe', 'biology'],
      run: () => ({ title: 'DNA Sequence Tools', placeholder: 'ATGGCC…', empty: 'Type or paste a DNA or RNA sequence', wait: 0, list: rows }),
    },
  ],
  sources: [{ title: 'DNA', match: /^[acgtu]{10,}$/i, top: true, search: rows }],
}

export const demo = 'ATGGCCATTGTAATGGGCCGC'
export const tests = [
  {
    query: 'ATGGCCATTGTAATGGGCCGC',
    rows: 7,
    first: 'GCGGCCCATTACAATGGCCAT',
    shows: ['TACCGGTAACATTACCCGGCG', 'CGCCGGGTAATGTTACCGGTA', 'AUGGCCAUUGUAAUGGGCCGC', 'MAIVMGR', '21 bases, 57.1% GC', '56.3 °C'],
    then: { pick: 0, copies: 'GCGGCCCATTACAATGGCCAT' },
  },
  { item: 0, type: 'augugg uaa', first: 'UUACCACAU', shows: ['MW*', 'ATGTGGTAA', '24 °C'] },
  { item: 0, type: 'ATN', shows: ['NAT', 'X', '3 bases, 0.0% GC'], hides: 'Melting' },
  { item: 0, type: 'AC', rows: 5, hides: 'Protein' },
  { item: 0, type: 'ATGQ', fails: 'Q is not a base' },
  { item: 0, rows: 0, shows: 'Type or paste' },
  { query: 'attach', rows: 0 },
]
