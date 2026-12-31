const fmt = (v) => (v && Math.abs(v) < 1e-4 ? v.toExponential(3) : v.toLocaleString(undefined, { maximumSignificantDigits: 5 }))

export default {
  id: 'half-life',
  title: 'Half-Life',
  about: 'How much of a substance is left after some time, from its half-life.',
  icon: 'atom',
  tags: ['Science'],
  items: [
    {
      title: 'Half-Life Decay',
      keywords: ['radioactive', 'isotope', 'exponential decay', 'remaining', 'nuclear', 'pharmacology', 'carbon dating'],
      args: [
        { name: 'half', placeholder: 'Half-life', type: 'number' },
        { name: 'time', placeholder: 'Time, same unit', type: 'number' },
        { name: 'start', placeholder: 'Start (100)', type: 'number', optional: true },
      ],
      run({ args }) {
        const half = +args.half
        const time = +args.time
        const start = +(args.start || 100)
        if (!(half > 0 && start > 0)) throw new Error('The half-life and the starting amount must be above zero')
        if (!(time >= 0)) throw new Error('The time passed can’t be negative')
        const share = 0.5 ** (time / half)
        const row = (hint, title) => ({ id: hint, title, hint, icon: 'atom', copy: title })
        return {
          title: `Half-life ${half}, after ${time}`,
          list: [
            row('Left', fmt(start * share)),
            row('Decayed', fmt(start * (1 - share))),
            row('Share left', `${fmt(100 * share)}%`),
            row('Half-lives passed', fmt(time / half)),
            row('Time until 1% is left', fmt(half * Math.log2(100))),
            row('Decay constant', `${fmt(Math.LN2 / half)} per unit of time`),
          ],
        }
      },
    },
  ],
}

export const demo = 'half-life'
export const tests = [
  { item: 0, args: { half: 5730, time: 11460 }, first: '25', shows: ['75', '25%', 'Half-life 5730, after 11460', '38,069', '0.00012097 per unit'], then: { pick: 0, copies: '25' } },
  { item: 0, args: { half: 8, time: 20, start: 400 }, first: '70.711', shows: ['17.678%', '2.5', '53.151'] },
  { item: 0, args: { half: 8, time: 0 }, first: '100' },
  { item: 0, args: { half: 0, time: 5 }, fails: 'above zero' },
  { item: 0, args: { half: 5, time: -5 }, fails: 'negative' },
]
