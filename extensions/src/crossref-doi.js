async function get(path, signal) {
  const res = await fetch('https://api.crossref.org/works' + path, { signal })
  if (!res.ok) throw new Error('Crossref is not answering. Try again in a minute.')
  return res
}

export default {
  id: 'crossref-doi',
  title: 'Research Papers',
  about: 'Find a paper by title, author or DOI and copy its link or BibTeX entry.',
  icon: 'school',
  tags: ['Live'],
  items: [
    {
      title: 'Search Research Papers',
      keywords: ['doi', 'crossref', 'bibtex', 'citation', 'journal', 'science'],
      run: () => ({
        title: 'Crossref',
        placeholder: 'Title and author, or a DOI',
        empty: 'Type a title, an author or a DOI',
        wait: 600,
        async list(query, { signal }) {
          if (!query.trim()) return []
          const doi = query.match(/\b10\.\d{4,}\/\S+/)?.[0]
          const find = doi ? `filter=doi:${encodeURIComponent(doi)}` : `query.bibliographic=${encodeURIComponent(query)}`
          const { message } = await (await get(`?rows=20&select=DOI,title,author,issued,container-title&${find}`, signal)).json()
          return message.items.map((p) => {
            const url = `https://doi.org/${p.DOI}`
            const [first, ...more] = p.author ?? []
            return {
              id: p.DOI,
              title: p.title?.[0]?.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').slice(0, 280) || p.DOI,
              subtitle: [first && (first.family ?? first.name) + (more[0] ? ' et al.' : ''), p['container-title']?.[0]].filter(Boolean).join(', '),
              icon: 'file',
              hint: String(p.issued?.['date-parts'][0][0] ?? ''),
              href: url,
              actions: [
                { title: 'Copy BibTeX', icon: 'quote', run: async () => ({ copy: (await (await get(`/${encodeURIComponent(p.DOI)}/transform/application/x-bibtex`)).text()).trim() }) },
                { title: 'Copy DOI Link', icon: 'link', run: () => ({ copy: url }) },
              ],
            }
          })
        },
      }),
    },
  ],
}

export const demo = 'research papers'
export const live = 'https://api.crossref.org/works?rows=1&select=DOI,title&filter=doi:10.1038%2F171737a0'

const API = 'https://api.crossref.org/works'
const dna = { DOI: '10.1038/171737a0', title: ['Molecular Structure of <i>Nucleic Acids</i> &amp; more'], author: [{ family: 'WATSON' }, { family: 'CRICK' }], issued: { 'date-parts': [[1953, 4, 25]] }, 'container-title': ['Nature'] }
const mock = {
  [API + '?rows=20&select=DOI,title,author,issued,container-title&filter=doi:10.1038%2F171737a0']: { message: { items: [dna] } },
  [API + '?rows=20&select=DOI,title,author,issued,container-title&query.bibliographic=dna']: { message: { items: [dna, { DOI: '10.5555/x', author: [{ name: 'A Group' }], issued: { 'date-parts': [[null]] } }] } },
  [API + '?rows=20']: { message: { items: [] } },
  [API + '/10.1038%2F171737a0/transform/application/x-bibtex']: ' @article{WATSON_1953 }\n',
}
export const tests = [
  { mock, item: 0, rows: 0, shows: 'an author or a DOI', then: [{ type: 'https://doi.org/10.1038/171737a0', rows: 1, first: 'Molecular Structure of Nucleic Acids & more', shows: ['WATSON et al., Nature', '1953'] }, { pick: 0, opens: 'https://doi.org/10.1038/171737a0' }] },
  { mock, item: 0, type: 'dna', rows: 2, shows: ['10.5555/x', 'A Group'], then: { action: 'BibTeX', copies: '@article{WATSON_1953 }' } },
  { mock, item: 0, type: 'zzz', rows: 0 },
  { mock: { 'https:': 429 }, item: 0, type: 'x', fails: 'Crossref is not answering' },
]
