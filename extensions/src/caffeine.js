const read = (text) => {
  const [, hour, minute = 0, half] = text.trim().match(/^(\d\d?)(?:[:.](\d\d))?\s*([ap])?m?$/i) ?? []
  if (!hour || hour > (half ? 12 : 23) || minute > 59) throw new Error('Write the time as 14:30 or 2:30 pm')
  return (half ? (hour % 12) + (half.toLowerCase() === 'p' ? 12 : 0) : +hour) * 60 + +minute
}

export default {
  id: 'caffeine',
  title: 'Caffeine Left',
  about: 'Estimate how much of your coffee is still in you tonight.',
  icon: 'coffee',
  tags: ['Health'],
  items: [
    {
      title: 'Caffeine Left Tonight',
      keywords: ['coffee', 'tea', 'espresso', 'energy drink', 'sleep'],
      args: [
        {
          name: 'drink',
          options: [
            { title: 'Coffee, 95 mg', value: '95' },
            { title: 'Large coffee, 190 mg', value: '190' },
            { title: 'Espresso, 63 mg', value: '63' },
            { title: 'Black tea, 47 mg', value: '47' },
            { title: 'Green tea, 28 mg', value: '28' },
            { title: 'Energy drink, 80 mg', value: '80' },
            { title: 'Cola, 34 mg', value: '34' },
          ],
        },
        { name: 'count', placeholder: 'Cups (1)', type: 'number', optional: true },
        { name: 'time', placeholder: 'When (now)', optional: true },
      ],
      run({ args }) {
        const mg = args.drink * (args.count || 1)
        if (!(mg > 0 && mg <= 2000)) throw new Error('Enter how many drinks you had')
        const now = new Date()
        const start = args.time ? read(args.time) : now.getHours() * 60 + now.getMinutes()
        // Half is gone after about 5 hours. In slow people it takes 8 or more.
        const left = (hours, half) => Math.round(mg * 0.5 ** (hours / half))
        return {
          title: `${mg} mg of Caffeine`,
          list: [2, 4, 6, 8, 10, 12, 16, 24].map((h) => {
            const at = new Date(((start + h * 60) % 1440) * 6e4).toLocaleTimeString(undefined, { timeZone: 'UTC', timeStyle: 'short' })
            const title = `${left(h, 5)} mg at ${at}`
            return { title, subtitle: `${left(h, 8)} mg if your body clears it slowly`, hint: `${h} h later`, icon: 'coffee', copy: title }
          }),
          actions: [{ title: 'About These Numbers', icon: 'info', run: () => `Half of the caffeine is gone after about 5 hours. It is an average: pregnancy, the pill, liver disease and some medicines slow it down, smoking speeds it up.\n\nFor most healthy adults, up to 400 mg a day is not linked to harm. In pregnancy the usual limit is 200 mg.` }],
        }
      },
    },
  ],
}

export const demo = 'caffeine'
export const tests = [
  { item: 0, rows: 8, shows: ['95 mg of Caffeine', '72 mg at 2:00 PM', '24 mg at 10:00 PM', '40 mg if your body clears it slowly', '10 h later'], then: { pick: 0, copies: '72 mg at 2:00 PM' } },
  { item: 0, args: { drink: '63', count: 2, time: '4:30 pm' }, shows: ['126 mg', '72 mg at 8:30 PM', '42 mg at 12:30 AM'], then: { action: 'About', shows: ['400 mg a day', '200 mg'] } },
  { item: 0, args: { time: 'noon' }, fails: 'Write the time as' },
  { item: 0, args: { count: -1 }, fails: 'how many drinks' },
]
