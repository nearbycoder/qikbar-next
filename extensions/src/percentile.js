const short = (n) => String(+n.toPrecision(10))

function rows(query) {
  // "p80 …" adds a percentile, "85 in …" asks for the rank of a value.
  const [, p, value, text] = query.match(/^\s*(?:p\s?(\d+\.?\d*)[\s:]+|(-?[\d.]+) in )?([^]*)$/i)
  // When spaces separate the numbers, commas belong to thousands.
  const list = /\d\s+[-−]?\d/.test(text) && !/,(?!\d{3}(?!\d))/.test(text) ? text.replaceAll(',', '') : text
  const all = (list.match(/(?<![\d.])[-−]?(\d+\.?\d*|\.\d+)/g) ?? []).map((n) => +n.replace('−', '-')).sort((a, b) => a - b)
  if (!all[1] || p > 100) return []
  const at = (share) => {
    const i = ((all.length - 1) * share) / 100
    const low = Math.floor(i)
    return short(all[low] + (i - low) * ((all[low + 1] ?? 0) - all[low]))
  }
  const row = (title, hint, subtitle) => ({ id: hint, title, hint, subtitle, copy: title })
  if (value) {
    const under = all.filter((v) => v < value).length
    const same = all.filter((v) => v === +value).length
    return [row(+(((under + same / 2) / all.length) * 100).toFixed(2) + '%', 'Percentile rank', `${under} of ${all.length} are lower, ${same} equal`)]
  }
  return [...new Set([+(p ?? 50), 50, 25, 75, 5, 10, 90, 95, 99])].map((x) => row(at(x), `P${x}`, { 25: 'First quartile', 50: 'Median', 75: 'Third quartile' }[x]))
}

export default {
  id: 'percentile',
  title: 'Percentile Calculator',
  about: 'Find percentiles and quartiles of a list, or the rank of one value in it.',
  icon: 'chart',
  tags: ['Math'],
  items: [
    {
      title: 'Percentile Calculator',
      keywords: ['quartile', 'p95', 'p99', 'median', 'rank', 'quantile'],
      run: ({ selection }) => ({
        title: 'Percentiles',
        placeholder: '12 15 20 31',
        empty: 'Type two or more numbers. Put “p80” first for another percentile, or “15 in” for the rank of 15.',
        wait: 0,
        query: selection.slice(0, 1e5),
        list: rows,
      }),
    },
  ],
}

export const demo = 'percentile'
export const tests = [
  // The same as PERCENTILE.INC in a spreadsheet.
  { item: 0, type: '1, 2, 3, 4, 5, 6, 7, 8, 9, 10', rows: 8, first: '5.5', shows: ['3.25', '7.75', '9.1', '9.55', '9.91', 'First quartile'], then: { pick: 0, copies: '5.5' } },
  { item: 0, type: 'p80 15 20 35 40 50', rows: 9, first: '42' },
  { item: 0, type: '1,200 1,300', first: '1250' },
  { item: 0, type: '100,200,300', first: '200' },
  { item: 0, type: '−5 10 20', shows: '2.5' },
  { item: 0, type: 'p0 3 1 2', first: '1' },
  { item: 0, type: 'p100 3 1 2', first: '3' },
  { item: 0, type: '85 in 60 70 85 90', rows: 1, first: '62.5%', shows: '2 of 4 are lower, 1 equal' },
  { selection: '10\n20', item: 0, first: '15' },
  { item: 0, rows: 0, shows: 'two or more numbers' },
  { item: 0, type: 'p120 1 2 3', rows: 0 },
  { item: 0, type: 'top ten', rows: 0 },
  { item: 0, type: '62 71 74 78 81 85 88 90 94 97', preview: true, rows: 8, first: '83', shows: '89.5' },
]
