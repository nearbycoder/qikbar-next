const LITERS = (l) => `${l.toFixed(1)} L`

export default {
  id: 'water-intake',
  title: 'Water Intake',
  about: 'A rough guide to how much a healthy adult should drink in a day.',
  icon: 'drop',
  tags: ['Health'],
  items: [
    {
      title: 'Daily Water Intake',
      keywords: ['hydration', 'drink', 'glasses', 'liters', 'fluid', 'how much water'],
      args: [
        { name: 'weight', placeholder: 'Weight', type: 'number' },
        { name: 'unit', options: ['kg', 'lb'], optional: true },
        { name: 'exercise', placeholder: 'Exercise, min', type: 'number', optional: true },
      ],
      run({ args }) {
        const kg = args.weight * (args.unit === 'lb' ? 0.45359237 : 1)
        const minutes = +(args.exercise || 0)
        if (!(kg >= 35 && kg <= 300)) throw new Error('Enter an adult weight from 35 to 300 kg')
        if (!(minutes >= 0 && minutes <= 300)) throw new Error('Enter from 0 to 300 minutes of exercise')
        // 30 to 35 ml per kg is all water. About a fifth of it comes from food. Need does not keep growing with body fat.
        const body = Math.min(kg, 100) * 0.8
        const sweat = (minutes / 60) * 0.5
        const low = body * 0.03 + sweat
        const high = body * 0.035 + sweat
        const row = (hint, title, subtitle) => ({ id: hint, title, subtitle, hint, icon: 'drop', copy: title })
        return {
          title: 'Water a Day',
          list: [
            row('To drink', `${LITERS(low)} to ${LITERS(high)}`, 'Tea, coffee and milk count too. Drink more in hot weather'),
            row('In glasses of 250 ml', `${Math.round(low * 4)} to ${Math.round(high * 4)}`, 'Spread them out: never more than about 1 L in an hour'),
            row('Good to know', 'Thirst and pale urine are better guides'),
            row('Exceptions', 'With heart or kidney disease, or when pregnant, follow your doctor'),
          ],
        }
      },
    },
  ],
}

export const demo = 'daily water intake'
export const tests = [
  { item: 0, args: { weight: 70 }, preview: true, rows: 4, first: '1.7 L to 2.0 L', shows: ['7 to 8', 'follow your doctor', '1 L in an hour'], then: { pick: 0, copies: '1.7 L to 2.0 L' } },
  { item: 0, args: { weight: 154.3, unit: 'lb', exercise: 60 }, first: '2.2 L to 2.5 L', shows: '9 to 10' },
  { item: 0, args: { weight: 250 }, first: '2.4 L to 2.8 L' },
  { item: 0, args: { weight: 10 }, fails: 'from 35 to 300 kg' },
  { item: 0, args: { weight: 70, exercise: 900 }, fails: 'from 0 to 300 minutes' },
]
