// The standard genetic code, with codons in the order U, C, A, G.
const CODE = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG'
// Name, codes, mass in daltons, side chain. `!` marks the nine that people must eat.
const DATA = `Alanine Ala A 89.09 nonpolar
Arginine Arg R 174.20 basic
Asparagine Asn N 132.12 polar
Aspartate Asp D 133.10 acidic
Cysteine Cys C 121.15 polar
Glutamate Glu E 147.13 acidic
Glutamine Gln Q 146.15 polar
Glycine Gly G 75.07 nonpolar
Histidine! His H 155.16 basic
Isoleucine! Ile I 131.17 nonpolar
Leucine! Leu L 131.17 nonpolar
Lysine! Lys K 146.19 basic
Methionine! Met M 149.21 nonpolar
Phenylalanine! Phe F 165.19 aromatic
Proline Pro P 115.13 nonpolar
Serine Ser S 105.09 polar
Threonine! Thr T 119.12 polar
Tryptophan! Trp W 204.23 aromatic
Tyrosine Tyr Y 181.19 aromatic
Valine! Val V 117.15 nonpolar
Stop - * - signal`

const codons = (letter) => [...CODE].flatMap((c, i) => (c === letter ? ['UCAG'[i >> 4] + 'UCAG'[(i >> 2) & 3] + 'UCAG'[i & 3]] : []))

function row(line) {
  const [name, three, one, mass, kind] = line.split(' ')
  const title = name.replace('!', '')
  const list = codons(one)
  return {
    title,
    subtitle: `${kind}${name === title ? '' : ', essential'}, ${list.join(' ')}`,
    hint: mass === '-' ? one : `${three}  ${one}  ${mass}`,
    icon: '🧬',
    // Codons are found as DNA, too.
    keywords: [...list.map((c) => c.replaceAll('U', 'T')), ...(one === 'D' ? ['aspartic acid'] : one === 'E' ? ['glutamic acid'] : one === 'M' ? ['start'] : [])],
    copy: mass === '-' ? list.join(', ') : three,
    actions: [
      { title: 'Copy Letter', icon: 'copy', run: () => ({ copy: one }) },
      { title: 'Copy Codons', icon: 'copy', run: () => ({ copy: list.join(', ') }) },
    ],
  }
}

export default {
  id: 'amino-acids',
  title: 'Amino Acids',
  about: 'The 20 amino acids with codes, codons, side chain and mass in daltons.',
  icon: '🧬',
  tags: ['Science'],
  items: [
    {
      title: 'Amino Acids',
      keywords: ['codon', 'protein', 'genetic code', 'one letter code', 'essential', 'biology', 'biochemistry'],
      run: () => ({ title: 'Amino Acids', placeholder: 'Name, code, codon or essential', empty: 'No such amino acid', list: DATA.split('\n').map(row) }),
    },
  ],
}

export const demo = 'amino acids'
export const tests = [
  { item: 0, rows: 21, first: 'Alanine', shows: ['Ala  A  89.09', 'nonpolar, GCU GCC GCA GCG'], then: { pick: 0, copies: 'Ala' } },
  { item: 0, type: 'aug', rows: 1, first: 'Methionine', shows: 'essential, AUG' },
  { item: 0, type: 'tgg', rows: 1, first: 'Tryptophan' },
  { item: 0, type: 'essential', rows: 9 },
  { item: 0, type: 'leucine', select: 'Leucine', shows: 'UUA UUG CUU CUC CUA CUG', then: { action: 'Copy Codons', copies: 'UUA, UUG, CUU, CUC, CUA, CUG' } },
  { item: 0, type: 'glutamic', then: { action: 'Copy Letter', copies: 'E' } },
  { item: 0, type: 'signal', then: { pick: 'Stop', copies: 'UAA, UAG, UGA' } },
  { item: 0, type: 'taurine', rows: 0, shows: 'No such amino acid' },
]
