const money = (n) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default {
  id: 'electricity-cost',
  title: 'Electricity Cost',
  about: 'What a device costs to run a day, a month and a year.',
  icon: 'bolt',
  tags: ['Money'],
  prefs: [{ name: 'price', label: 'Price of 1 kWh', type: 'number', placeholder: '0.30', help: 'It is on your electricity bill.' }],
  items: [
    {
      title: 'Electricity Cost of a Device',
      keywords: ['power', 'watt', 'kwh', 'energy', 'appliance', 'bill', 'standby'],
      args: [
        { name: 'watts', placeholder: 'Power in watts', type: 'number' },
        { name: 'hours', placeholder: 'Hours a day (24)', type: 'number', optional: true },
      ],
      run({ args, prefs }) {
        const watts = +args.watts
        const hours = +(args.hours || 24)
        if (!(watts > 0 && watts <= 1e9 && hours > 0 && hours <= 24 && prefs.price >= 0)) throw new Error('Enter the power in watts and up to 24 hours a day')
        const day = (watts * hours) / 1000
        return {
          title: `${watts} W, ${hours} h a Day`,
          list: Object.entries({ 'A year': 365, 'A month': 365 / 12, 'A day': 1 }).map(([hint, days]) => ({
            id: hint,
            title: money(day * days * prefs.price),
            subtitle: `${(day * days).toLocaleString(undefined, { maximumFractionDigits: 2 })} kWh at ${prefs.price}`,
            hint,
            icon: 'bolt',
            copy: (day * days * prefs.price).toFixed(2),
          })),
        }
      },
    },
  ],
}

export const demo = 'electricity cost'
export const tests = [
  { prefs: { price: 0.3 }, item: 0, args: { watts: 1500, hours: 2 }, rows: 3, first: '328.50', shows: ['1,095 kWh at 0.3', '27.38', '91.25 kWh', '0.90'], then: { pick: 0, copies: '328.50' } },
  { prefs: { price: 0.25 }, item: 0, args: { watts: 10 }, first: '21.90', shows: '10 W, 24 h a Day' },
  { prefs: { price: 0.3 }, item: 0, args: { watts: 10, hours: 25 }, fails: 'up to 24 hours a day' },
]
