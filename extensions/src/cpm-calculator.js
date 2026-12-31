const number = (n, digits = 2, most = digits) => n.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: most })

export default {
  id: 'cpm-calculator',
  title: 'CPM Calculator',
  about: 'Ad cost, impressions or CPM: enter two and get the third.',
  icon: 'eye',
  tags: ['Money'],
  items: [
    {
      title: 'Calculate CPM',
      keywords: ['cost per mille', 'thousand', 'impressions', 'ads', 'advertising', 'cpc', 'media'],
      args: [
        { name: 'cost', placeholder: 'Cost', type: 'number', optional: true },
        { name: 'views', placeholder: 'Impressions', type: 'number', optional: true },
        { name: 'cpm', placeholder: 'CPM', type: 'number', optional: true },
      ],
      run({ args }) {
        let [cost, views, cpm] = [args.cost, args.views, args.cpm].map(Number)
        if ([cost, views, cpm].filter((n) => n > 0 && n < 1e15).length !== 2 || cost + views + cpm < Math.max(cost, views, cpm)) throw new Error('Fill in two of the three and leave one empty')
        const [answer, hint] = !cpm
          ? [number((cpm = (cost / views) * 1000)), 'Cost per 1,000 impressions']
          : !cost
            ? [number((cost = (views * cpm) / 1000)), 'Cost']
            : [number((views = (cost / cpm) * 1000), 0), 'Impressions']
        return {
          title: 'CPM',
          list: [
            { id: 'answer', title: answer, hint, icon: 'eye', copy: answer },
            ...[0.5, 1, 2].map((rate) => {
              // Clicks can cost less than a cent.
              const click = number(cpm / 10 / rate, 2, 4)
              return { id: `${rate}`, title: click, hint: `At ${rate}% CTR`, section: 'Cost per click', subtitle: `${number((views * rate) / 100, 0)} clicks`, icon: 'compass', copy: click }
            }),
          ],
        }
      },
    },
  ],
}

export const demo = 'cpm'
export const tests = [
  { item: 0, args: { cost: 500, views: 125000 }, rows: 4, first: '4.00', shows: ['Cost per 1,000', '0.40', '1,250 clicks'], then: { pick: 0, copies: '4.00' } },
  { item: 0, args: { views: 2000000, cpm: 7.5 }, first: '15,000.00', then: { pick: 0, copies: '15,000.00' } },
  { item: 0, args: { cost: 300, cpm: 6 }, first: '50,000', shows: 'Impressions' },
  { item: 0, args: { cost: 1, views: 10000 }, first: '0.10', shows: ['0.02', '0.005'] },
  { item: 0, args: { cost: 300 }, fails: 'Fill in two of the three' },
  { item: 0, args: { cost: 300, views: 5, cpm: 6 }, fails: 'leave one empty' },
  { item: 0, args: { cost: 300, views: 5, cpm: -6 }, fails: 'Fill in two' },
]
