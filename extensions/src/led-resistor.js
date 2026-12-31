const E24 = [10, 11, 12, 13, 15, 16, 18, 20, 22, 24, 27, 30, 33, 36, 39, 43, 47, 51, 56, 62, 68, 75, 82, 91]
// Typical forward voltages at 20 mA. The datasheet of the LED knows better.
const LEDS = { 'Red, 2 V': 2, 'Yellow, 2.1 V': 2.1, 'Green, 3 V': 3, 'White or blue, 3.2 V': 3.2, 'Infrared, 1.4 V': 1.4 }

const sig = (v) => +v.toPrecision(3)
const ohms = (v) => (v >= 1e3 ? `${sig(v / 1e3)} kΩ` : `${sig(v)} Ω`)
const watts = (v) => (v < 1 ? `${sig(v * 1e3)} mW` : `${sig(v)} W`)

/** The next standard value up, so the current stays at or below the target. */
function standard(r) {
  for (let size = 0.01; ; size *= 10) for (const n of E24) if (n * size >= r * 0.99999) return sig(n * size)
}

export default {
  id: 'led-resistor',
  title: 'LED Resistor',
  about: 'Find the series resistor for an LED, and how much heat it must take.',
  icon: '💡',
  tags: ['Science'],
  items: [
    {
      title: 'LED Resistor',
      keywords: ['series resistor', 'electronics', 'current limiting', 'forward voltage', 'arduino', 'ohm'],
      args: [
        { name: 'supply', placeholder: 'Supply, V', type: 'number' },
        { name: 'led', options: Object.keys(LEDS), optional: true },
        { name: 'count', placeholder: 'LEDs (1)', type: 'number', optional: true },
        { name: 'current', placeholder: 'mA (20)', type: 'number', optional: true },
      ],
      run({ args }) {
        const supply = +args.supply
        const count = +(args.count || 1)
        const amps = (args.current || 20) / 1e3
        const led = args.led || Object.keys(LEDS)[0]
        if (!(supply > 0)) throw new Error('Enter the supply voltage')
        if (supply > 60) throw new Error('More than 60 V is dangerous to touch. Use an LED driver instead')
        if (!(Number.isInteger(count) && count > 0)) throw new Error('Enter a whole number of LEDs')
        if (!(amps >= 1e-5 && amps <= 10)) throw new Error('Enter a current from 0.01 to 10,000 mA')
        const drop = supply - LEDS[led] * count
        if (!(drop > 0)) throw new Error(`${count > 1 ? `${count} of these LEDs need` : 'This LED needs'} more than ${sig(LEDS[led] * count)} V`)
        const r = drop / amps
        const use = standard(r)
        const real = drop / use
        const heat = drop * real
        const rating = [0.125, 0.25, 0.5, 1, 2, 3, 5, 10].find((w) => w >= heat * 2)
        const row = (hint, title, subtitle) => ({ id: hint, title, subtitle, hint, icon: 'bolt', copy: title })
        return {
          title: `${supply} V, ${count} × ${led}`,
          list: [
            row('Use this resistor', ohms(use), 'Next standard value. Check the LED’s datasheet'),
            row('Exact value', ohms(r), `${sig(drop)} V left for the resistor`),
            row('Current you get', `${sig(real * 1e3)} mA`),
            row('Heat in the resistor', watts(heat), rating ? `Choose one rated ${rating} W or more` : 'Too hot for a resistor: use an LED driver'),
          ],
        }
      },
    },
  ],
}

export const demo = 'led resistor'
export const tests = [
  { item: 0, args: { supply: 5 }, first: '150 Ω', shows: ['5 V, 1 × Red, 2 V', '20 mA', '60 mW', 'rated 0.125 W'], then: { pick: 0, copies: '150 Ω' } },
  { item: 0, args: { supply: 12, led: 'White or blue, 3.2 V', count: 3 }, first: '120 Ω', shows: ['12 V, 3 × White or blue', '2.4 V left', '48 mW'] },
  { item: 0, args: { supply: 9 }, first: '360 Ω', shows: ['350 Ω', '19.4 mA', '136 mW', 'rated 0.5 W'] },
  { item: 0, args: { supply: 48, current: 1000 }, shows: 'use an LED driver' },
  { item: 0, args: { supply: 230 }, fails: 'Use an LED driver' },
  { item: 0, args: { supply: 3, led: 'White or blue, 3.2 V' }, fails: 'This LED needs more than 3.2 V' },
  { item: 0, args: { supply: 5, count: 3 }, fails: '3 of these LEDs need more than 6 V' },
  { item: 0, args: { supply: 5, current: 0.001 }, fails: 'from 0.01' },
  { item: 0, args: { supply: -5 }, fails: 'supply voltage' },
]
