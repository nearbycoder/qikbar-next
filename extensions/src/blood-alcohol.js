function submit({ drinks, grams, hours, weight, sex }) {
  if (!(drinks > 0 && drinks <= 50)) throw new Error('Enter how many drinks, up to 50')
  if (!(weight >= 35 && weight <= 300)) throw new Error('Enter an adult weight from 35 to 300 kg')
  if (!(hours >= 0 && hours <= 72)) throw new Error('Enter from 0 to 72 hours')
  // Widmark: grams over body water, less what the liver clears. People differ, hence a wide range.
  const peak = (drinks * grams) / (weight * 10 * (sex === 'Male' ? 0.68 : 0.55))
  const low = Math.max(0, peak * 0.85 - 0.02 * hours)
  const high = Math.max(0, peak * 1.2 - 0.01 * hours)
  const range = `${low.toFixed(2)}% to ${high.toFixed(2)}%`
  const danger = high >= 0.25 ? '\n\n**This much can kill.** Call emergency services if someone can’t be woken, breathes slowly, is cold or blue, or vomits while passed out. Don’t leave them alone.' : ''
  return {
    title: 'Blood Alcohol Estimate',
    detail: `# ${range}\n\n**Do not drive or operate machines after drinking, whatever this says.** It is a guess from averages, not a test. Food, medicines, health and stronger drinks can put you well above it, and driving gets worse from the first drink.${danger}\n\nIt can take ${Math.ceil((peak * 1.2) / 0.01)} hours or more from the first drink until all alcohol has left the body. Only time helps: coffee, water and showers don’t.\n\n*Percent is grams per 100 ml of blood. ${range.replace(/[\d.]+%/g, (p) => `${(parseFloat(p) * 10).toFixed(1)}‰`)}.*`,
    copy: `Blood alcohol roughly ${range}. A guess, never a reason to drive.`,
  }
}

export default {
  id: 'blood-alcohol',
  title: 'Blood Alcohol Estimate',
  about: 'A rough blood alcohol estimate. It can never tell you that driving is safe.',
  icon: '🍷',
  tags: ['Health'],
  items: [
    {
      title: 'Blood Alcohol Estimate',
      keywords: ['bac', 'drinks', 'beer', 'wine', 'promille', 'widmark', 'sober', 'units'],
      run: () => ({
        title: 'Blood Alcohol Estimate',
        button: 'Estimate',
        form: [
          { name: 'drinks', label: 'Drinks', type: 'number' },
          {
            name: 'grams',
            label: 'Size of one drink',
            type: 'select',
            value: '14',
            options: [
              { title: 'US standard drink: 350 ml beer, 14 g', value: '14' },
              { title: 'EU or AU standard drink: 250 ml beer, 10 g', value: '10' },
              { title: 'UK unit, 8 g', value: '8' },
              { title: 'Half a liter of beer, 20 g', value: '20' },
            ],
          },
          { name: 'hours', label: 'Hours since the first drink', type: 'number' },
          { name: 'weight', label: 'Weight in kg', type: 'number' },
          { name: 'sex', label: 'Sex', type: 'select', value: 'Female', options: ['Female', 'Male'] },
        ],
        submit,
      }),
    },
  ],
}

export const demo = 'blood alcohol estimate'
const at = (drinks, weight, hours, more) => ({ item: 0, submit: { drinks, weight, hours, ...more } })
export const tests = [
  { ...at(3, 80, 2, { sex: 'Male' }), shows: ['# 0.03% to 0.07%', 'Do not drive', '0.3‰ to 0.7‰', 'take 10 hours or more', 'not a test'], hides: 'can kill', then: { enter: true, copies: /never a reason to drive/ } },
  { ...at(2, 60, 0), shows: '# 0.07% to 0.10%' },
  { ...at(1, 80, 24), shows: ['# 0.00% to 0.00%', 'Do not drive'] },
  { ...at(12, 60, 1), shows: ['This much can kill', 'Call emergency services'] },
  { ...at(0, 60, 1), fails: 'up to 50' },
  { ...at(2, 5, 1), fails: 'from 35 to 300 kg' },
  { ...at(2, 60, -1), fails: 'from 0 to 72 hours' },
]
