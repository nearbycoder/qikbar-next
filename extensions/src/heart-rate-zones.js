const ZONES = [
  ['Very light', 'Warming up and recovering'],
  ['Light', 'Easy pace, you can chat'],
  ['Moderate', 'Steady pace, short sentences'],
  ['Hard', 'Threshold work, single words'],
  ['Maximum', 'Short intervals only'],
]

export default {
  id: 'heart-rate-zones',
  title: 'Heart Rate Zones',
  about: 'Five training zones from your age, and your resting pulse if you know it.',
  icon: 'heart',
  tags: ['Health'],
  items: [
    {
      title: 'Heart Rate Zones',
      keywords: ['pulse', 'bpm', 'training', 'cardio', 'running', 'maximum heart rate', 'zone 2', 'karvonen'],
      args: [
        { name: 'age', placeholder: 'Age', type: 'number' },
        { name: 'rest', placeholder: 'Resting pulse', type: 'number', optional: true },
      ],
      run({ args }) {
        const { age } = args
        const rest = +(args.rest || 0)
        if (!(age >= 10 && age <= 100)) throw new Error('Enter an age from 10 to 100')
        if (args.rest && !(rest >= 30 && rest <= 110)) throw new Error('Enter a resting pulse from 30 to 110')
        // Tanaka, 2001. It fits older people better than 220 minus age.
        const max = 208 - 0.7 * age
        // With a resting pulse, shares are of the range between rest and maximum (Karvonen).
        const at = (share) => Math.round(rest + (max - rest) * share)
        const row = (hint, title, subtitle) => ({ id: hint, title, subtitle, hint, icon: 'heart', copy: title })
        return {
          title: `Zones at ${age}`,
          list: [
            row('Maximum', `${Math.round(max)} bpm`, 'Estimated: yours can easily be 10 beats higher or lower'),
            ...ZONES.map(([name, use], i) => row(`Zone ${i + 1}, ${name.toLowerCase()}`, `${at(0.5 + i / 10)}–${at(0.6 + i / 10)} bpm`, use)),
          ],
        }
      },
    },
  ],
}

export const demo = 'heart rate zones'
export const tests = [
  { item: 0, args: { age: 40 }, preview: true, rows: 6, first: '180 bpm', shows: ['Zone 2, light', '90–108 bpm', '108–126 bpm', '162–180 bpm', '10 beats higher or lower'], then: { pick: 2, copies: '108–126 bpm' } },
  { item: 0, args: { age: 40, rest: 60 }, shows: ['120–132 bpm', '132–144 bpm', '168–180 bpm'] },
  { item: 0, args: { age: 5 }, fails: 'from 10 to 100' },
  { item: 0, args: { age: 40, rest: 200 }, fails: 'from 30 to 110' },
]
