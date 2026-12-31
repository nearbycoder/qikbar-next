const DAYS = { year: 365, month: 365 / 12, week: 7, day: 1 }
const money = (value, currency) => value.toLocaleString(undefined, { style: 'currency', currency, maximumFractionDigits: value < 100 ? undefined : 0 })

export default {
  id: 'cost-of-downtime',
  title: 'Cost of Downtime',
  about: 'Estimate what an outage costs in lost sales and lost working time.',
  icon: 'dollar',
  tags: ['Money'],
  prefs: [{ name: 'currency', label: 'Currency', type: 'select', value: 'USD', options: ['USD', 'EUR', 'GBP', 'CHF', 'CAD', 'AUD', 'JPY', 'INR'] }],
  items: [
    {
      title: 'Estimate Cost of Downtime',
      keywords: ['outage', 'incident', 'lost revenue', 'sla', 'uptime'],
      run: () => ({
        title: 'Cost of Downtime',
        button: 'Estimate',
        form: [
          { name: 'minutes', label: 'Minutes offline', type: 'number', value: 60 },
          { name: 'revenue', label: 'Online revenue', type: 'number', placeholder: '500000', value: 0 },
          { name: 'per', label: 'Revenue is per', type: 'select', value: 'year', options: Object.keys(DAYS) },
          { name: 'busy', label: 'How busy was it? 1 is an average hour, 3 is three times as busy', type: 'number', value: 1 },
          { name: 'lost', label: 'Sales lost for good, in percent', type: 'number', value: 100, help: 'Some customers come back later.' },
          { name: 'people', label: 'People who could not work', type: 'number', value: 0 },
          { name: 'wage', label: 'Cost of one person per hour', type: 'number', value: 50, help: 'Pay, taxes and benefits.' },
          { name: 'fix', label: 'Other costs, such as refunds', type: 'number', value: 0 },
        ].map((f) => (f.type === 'number' ? { ...f, check: (v) => (v >= 0 && (f.name !== 'lost' || v <= 100) ? '' : f.name === 'lost' ? 'Enter 0 to 100' : 'Enter 0 or more') } : f)),
        submit({ minutes, revenue, per, busy, lost, people, wage, fix }, { prefs }) {
          const hours = minutes / 60
          const sales = (revenue / DAYS[per] / 24) * hours * busy * (lost / 100)
          const work = people * wage * hours
          const total = sales + work + fix
          if (!total) throw new Error('Enter the revenue or the people affected')
          const show = (v) => money(v, prefs.currency)
          return {
            title: 'Estimate',
            detail: `# ${show(total)}\n\n${minutes ? `for ${minutes.toLocaleString()} minute${minutes === 1 ? '' : 's'} offline, ${show(total / minutes)} a minute` : 'without any time offline'}.\n\nAn estimate. It leaves out lost trust, search ranking and penalties in contracts.`,
            meta: [{ label: 'Lost sales', value: show(sales) }, { label: 'Lost working time', value: show(work) }, { label: 'Other costs', value: show(fix) }],
            copy: show(total),
          }
        },
      }),
    },
  ],
}

export const demo = 'cost of downtime'
export const tests = [
  { name: '876,000 a year is 100 an hour', item: 0, then: [{ submit: { revenue: 876000, minutes: 90, people: 4, wage: 60, fix: 40 }, shows: ['$550', '$150', '$360', '$40', '$6.11 a minute', 'An estimate'] }, { enter: true, copies: '$550' }] },
  { prefs: { currency: 'EUR' }, item: 0, then: { submit: { revenue: 2400, per: 'day', busy: 3, lost: 50 }, shows: '€150' } },
  { prefs: { currency: 'JPY' }, item: 0, then: { submit: { revenue: 1000000, minutes: 7 }, shows: ['¥13\n', '¥2 a minute'] } },
  { item: 0, then: { submit: { minutes: 0, fix: 40 }, shows: ['$40', 'without any time offline'] } },
  { item: 0, then: { submit: {}, fails: 'Enter the revenue' } },
  { item: 0, then: { submit: { lost: 120 }, shows: 'Enter 0 to 100' } },
  { item: 0, then: { submit: { minutes: -1 }, shows: 'Enter 0 or more' } },
]
