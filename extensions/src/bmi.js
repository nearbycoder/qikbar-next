/** Adds up `5 ft 11`, `180 cm` or `11 st 4 lb`. A number without a unit gets `bare`, or `next` after a first part. */
function read(text, units, bare, next) {
  let sum = 0
  for (const [, n, unit] of text.replace(/,(?=\d)/g, '.').matchAll(/(\d*\.?\d+)\s*([a-z'"′″’”]*)/gi)) {
    sum += n * units[unit.toLowerCase() || bare]
    // 1 m 80 goes on in centimeters.
    bare = unit === 'm' ? 'cm' : next
  }
  return sum
}
const HEIGHT = { cm: 1, m: 100, ft: 30.48, "'": 30.48, '′': 30.48, '’': 30.48, in: 2.54, '"': 2.54, '″': 2.54, '”': 2.54, feet: 30.48, inches: 2.54 }
const WEIGHT = { kg: 1, lb: 0.45359237, lbs: 0.45359237, st: 6.35029318, pounds: 0.45359237, stone: 6.35029318 }

export default {
  id: 'bmi',
  title: 'BMI Calculator',
  about: 'Body mass index for adults, and the healthy weight range for a height.',
  icon: 'scale',
  tags: ['Health'],
  items: [
    {
      title: 'BMI Calculator',
      keywords: ['body mass index', 'weight', 'height', 'healthy', 'overweight', 'ideal weight'],
      args: [
        { name: 'height', placeholder: 'Height, 180 cm or 5 ft 11' },
        { name: 'weight', placeholder: 'Weight, 75 kg or 165 lb' },
      ],
      run({ args }) {
        let cm = read(args.height, HEIGHT, 'cm', 'in')
        if (cm < 3) cm *= 100
        const kg = read(args.weight, WEIGHT, 'kg', 'lb')
        if (!(cm >= 120 && cm <= 250)) throw new Error('Enter an adult height, such as 180 cm or 5 ft 11')
        if (!(kg >= 20 && kg <= 400)) throw new Error('Enter a weight, such as 75 kg or 165 lb')
        const square = (cm / 100) ** 2
        const bmi = +(kg / square).toFixed(1)
        const range = (unit) => `${Math.ceil((18.5 * square) / unit)} to ${Math.floor((24.9 * square) / unit)}`
        const row = (hint, title, subtitle) => ({ id: hint, title, subtitle, hint, icon: 'scale', copy: title })
        return {
          title: `${args.height}, ${args.weight}`,
          list: [
            row('BMI', bmi.toFixed(1), `${bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Healthy range' : bmi < 30 ? 'Overweight' : 'Obese range'}, by the WHO bands for adults`),
            row('Healthy weight for this height', `${range(1)} kg`, `${range(WEIGHT.lb)} lb`),
            row('Limits', 'A rough screen, not a diagnosis', 'It can’t tell muscle from fat'),
          ],
        }
      },
    },
  ],
}

export const demo = 'bmi'
const at = (height, weight) => ({ item: 0, args: { height, weight } })
export const tests = [
  { ...at('180 cm', '75 kg'), first: '23.1', rows: 3, shows: ['Healthy range', '60 to 80 kg', '133 to 177 lb', 'not a diagnosis'], then: { pick: 0, copies: '23.1' } },
  { ...at('5\'11"', '165 lb'), first: '23.0' },
  { ...at('5 ft 11', '11 st 11'), first: '23.0' },
  { ...at('180,5', '75,5 kg'), first: '23.2' },
  { ...at('1,80 m', '80'), first: '24.7' },
  { ...at('1m80', '80'), first: '24.7' },
  { ...at('1.65m', '82'), first: '30.1', shows: 'Obese range' },
  { ...at('1.65', '50'), first: '18.4', shows: 'Underweight' },
  { ...at('170', '75'), first: '26.0', shows: 'Overweight' },
  { ...at('tall', '75'), fails: 'Enter an adult height' },
  { ...at('180', '75 stones'), fails: 'Enter a weight' },
]
