// Name, million km², then for continents the highest point, for oceans the deepest one.
const CONTINENTS =
  'Asia,44.6,Mount Everest,8849|Africa,30.4,Kilimanjaro,5895|North America,24.2,Denali,6190|South America,17.8,Aconcagua,6961|Antarctica,14.2,Vinson,4892|Europe,10,Elbrus,5642|Oceania,8.5,Puncak Jaya,4884'
const OCEANS =
  'Pacific Ocean,168.7,Challenger Deep,10935|Atlantic Ocean,85.1,Puerto Rico Trench,8376|Indian Ocean,70.6,Sunda Trench,7192|Southern Ocean,22,South Sandwich Trench,7434|Arctic Ocean,15.6,Molloy Deep,5550'

const number = (n) => Number(n).toLocaleString('en', { maximumFractionDigits: 1 })

const rows = [CONTINENTS, OCEANS].flatMap((all, sea) =>
  all.split('|').map((line) => {
    const [title, area, point, m] = line.split(',')
    const size = `${number(area)} million km²`
    return {
      title,
      section: sea ? 'Oceans' : 'Continents',
      icon: sea ? '🌊' : 'globe',
      subtitle: `${sea ? 'Deepest' : 'Highest'} point: ${point}, ${number(m)} m`,
      // Of all land, or of the whole ocean.
      hint: `${size}, ${Math.round((area / (sea ? 362 : 149.7)) * 100)}%`,
      copy: `${title}: ${size}, ${number(area / 2.59)} million mi²`,
    }
  }),
)

export default {
  id: 'continents-oceans',
  title: 'Continents and Oceans',
  about: 'Size, highest and deepest point of the seven continents and five oceans.',
  icon: 'globe',
  tags: ['Knowledge'],
  items: [
    {
      title: 'Continents and Oceans',
      keywords: ['area', 'largest', 'deepest', 'geography', 'world'],
      run: () => ({ title: 'Continents and Oceans', placeholder: 'Name', empty: 'No continent or ocean by that name', list: rows }),
    },
  ],
}

export const demo = 'continents and oceans'
export const tests = [
  { item: 0, rows: 12, first: 'Asia', shows: ['44.6 million km², 30%', 'Highest point: Mount Everest, 8,849 m'], then: { enter: true, copies: 'Asia: 44.6 million km², 17.2 million mi²' } },
  { item: 0, type: 'challenger', rows: 1, first: 'Pacific Ocean', shows: ['168.7 million km², 47%', 'Deepest point: Challenger Deep, 10,935 m'] },
  { item: 0, type: 'oceans', rows: 5 },
  { item: 0, type: 'atlantis', rows: 0, shows: 'No continent or ocean' },
]
