const LEVELS = [
  { title: 'No exercise', value: '1.2' },
  { title: 'Exercise 1 to 3 days a week', value: '1.375' },
  { title: 'Exercise 4 or 5 days a week', value: '1.55' },
  { title: 'Hard exercise every day', value: '1.725' },
]

export default {
  id: 'calorie-needs',
  title: 'Calorie Needs',
  about: 'Estimate how many calories an adult burns in a day. Nothing is stored.',
  icon: 'fire',
  tags: ['Health'],
  items: [
    {
      title: 'Daily Calorie Needs',
      keywords: ['tdee', 'bmr', 'metabolic rate', 'diet', 'kcal'],
      run: () => ({
        title: 'Daily Calorie Needs',
        button: 'Estimate',
        form: [
          { name: 'units', label: 'Units', type: 'select', value: 'cm and kg', options: ['cm and kg', 'inches and pounds'] },
          { name: 'height', label: 'Height', type: 'number' },
          { name: 'weight', label: 'Weight', type: 'number' },
          { name: 'age', label: 'Age', type: 'number', check: (v) => (v >= 18 && v <= 100 ? '' : 'The formula is for adults from 18 to 100') },
          { name: 'sex', label: 'Sex', type: 'select', value: 'Female', options: ['Female', 'Male'] },
          { name: 'level', label: 'Activity', type: 'select', value: '1.2', options: LEVELS },
        ],
        submit({ units, height, weight, age, sex, level }) {
          const us = units !== 'cm and kg'
          const cm = height * (us ? 2.54 : 1)
          const kg = weight * (us ? 0.45359237 : 1)
          if (!(cm >= 120 && cm <= 250 && kg >= 30 && kg <= 300)) throw new Error(`Check height and weight: they should be in ${units}`)
          // Mifflin and St Jeor, 1990.
          const rest = 10 * kg + 6.25 * cm - 5 * age + (sex === 'Male' ? 5 : -161)
          const day = rest * level
          const row = (hint, v, subtitle) => ({ id: hint, title: `${(Math.round(v / 10) * 10).toLocaleString()} kcal`, subtitle, hint, icon: 'fire', copy: `${Math.round(v / 10) * 10} kcal` })
          const low = sex === 'Male' ? 1500 : 1200
          return {
            title: 'Calories a Day',
            list: [
              row('To keep your weight', day, 'An estimate: it is often off by 10% or more'),
              row('At complete rest', rest, 'Basal metabolic rate'),
              // No such advice for people who are thin, or when it would mean eating very little.
              ...(kg / (cm / 100) ** 2 >= 20 && day - 250 >= low ? [row('To lose weight slowly', day - 250, 'About 1 kg a month. Not when pregnant or ill')] : []),
              row('To gain weight slowly', day + 250, 'About 1 kg a month'),
            ],
          }
        },
      }),
    },
  ],
}

export const demo = 'daily calorie needs'
export const tests = [
  { item: 0, submit: { height: 180, weight: 80, age: 30, sex: 'Male', level: '1.55' }, rows: 4, first: '2,760 kcal', shows: ['1,780 kcal', '2,510 kcal', '3,010 kcal', 'off by 10% or more'], then: { pick: 0, copies: '2760 kcal' } },
  { item: 0, submit: { height: 65, weight: 130, age: 40, units: 'inches and pounds' }, first: '1,510 kcal', shows: ['1,260 kcal', '1,260 kcal'] },
  { item: 0, submit: { height: 170, weight: 50, age: 25 }, rows: 3, hides: 'lose weight' },
  { item: 0, submit: { height: 150, weight: 48, age: 70 }, hides: 'lose weight' },
  { item: 0, submit: { height: 180, weight: 80, age: 12 }, shows: 'for adults from 18' },
  { item: 0, submit: { height: 5.9, weight: 80, age: 30 }, fails: 'should be in cm and kg' },
]
