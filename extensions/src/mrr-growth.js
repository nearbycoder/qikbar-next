const money = (n) => Math.round(n).toLocaleString()
const percent = (n) => `${(n * 100).toLocaleString(undefined, { maximumFractionDigits: 2 })}%`
const row = (hint, title, subtitle, icon = 'chart') => ({ id: hint, title, hint, subtitle, icon, copy: title })

export default {
  id: 'mrr-growth',
  title: 'MRR Growth',
  about: 'Monthly growth of recurring revenue, the yearly rate and where it leads.',
  icon: 'chart',
  tags: ['Money'],
  items: [
    {
      title: 'MRR Growth',
      keywords: ['arr', 'saas', 'recurring revenue', 'cmgr', 'month over month'],
      args: [
        { name: 'before', placeholder: 'MRR before', type: 'number' },
        { name: 'now', placeholder: 'MRR now', type: 'number' },
        { name: 'months', placeholder: 'Months between (1)', type: 'number', optional: true },
      ],
      run({ args }) {
        const [before, now, months] = [args.before, args.now, args.months || 1].map(Number)
        if (!(before > 0 && now > 0 && now < 1e15 && months > 0 && months <= 600)) throw new Error('Enter the MRR before and now, both above 0, and the months between them')
        const growth = (now / before) ** (1 / months)
        if (!(growth < 1e6)) throw new Error('The MRR before is too small to compare with')
        const double = Math.log(2) / Math.log(growth)
        return {
          title: `MRR from ${money(before)} to ${money(now)}`,
          list: [
            row('Growth a month', percent(growth - 1), months > 1 ? 'Compound rate (CMGR)' : undefined, 'percent'),
            row('Growth a year at this rate', percent(growth ** 12 - 1), undefined, 'percent'),
            row('ARR now', money(now * 12), '12 times the MRR', 'dollar'),
            row('MRR in 12 months', money(now * growth ** 12), 'If the rate stays the same', 'dollar'),
            ...(double > 0 && double < 1200 ? [row('Time to double', `${double.toFixed(1)} months`, undefined, 'clock')] : []),
          ],
        }
      },
    },
  ],
}

export const demo = 'mrr growth'
export const tests = [
  { item: 0, args: { before: 10000, now: 10500 }, rows: 5, first: '5%', shows: ['79.59%', '126,000', '18,856', '14.2 months'], preview: true, then: { pick: 2, copies: '126,000' } },
  { item: 0, args: { before: 1000, now: 4000, months: 12 }, first: '12.25%', shows: ['Compound rate', '300%', '6.0 months', '16,000'] },
  { item: 0, args: { before: 1000, now: 900 }, rows: 4, first: '-10%' },
  { item: 0, args: { before: 0, now: 900 }, fails: 'both above 0' },
]
