/** Each system: labels, and liters or gallons used for a distance. */
const SYSTEMS = {
  'km, L/100 km, price per liter': ['L', (distance, use) => (distance * use) / 100],
  'miles, US mpg, price per gallon': ['gal', (distance, use) => distance / use],
  // An imperial gallon is 4.54609 liters.
  'miles, UK mpg, price per liter': ['L', (distance, use) => (distance / use) * 4.54609],
}
const money = (n) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const row = (hint, n, subtitle) => ({ id: hint, title: money(n), hint, subtitle, icon: 'dollar', copy: n.toFixed(2) })
const positive = (v = 1) => (v > 0 && v < 1e9 ? '' : 'Enter a number above 0')

export default {
  id: 'fuel-cost',
  title: 'Fuel Cost',
  about: 'What the fuel for a trip costs, one way, return and per person.',
  icon: 'car',
  tags: ['Money'],
  items: [
    {
      title: 'Fuel Cost of a Trip',
      keywords: ['gas', 'petrol', 'diesel', 'car', 'mpg', 'drive', 'share'],
      run(ctx) {
        const car = ctx.store.get('car') ?? {}
        return {
          title: 'Fuel Cost',
          button: 'Calculate',
          form: [
            { name: 'distance', label: 'Distance one way', type: 'number', check: positive },
            { name: 'use', label: 'Fuel use of the car', type: 'number', placeholder: '6.5', value: car.use, check: positive },
            { name: 'price', label: 'Fuel price', type: 'number', value: car.price, check: positive },
            { name: 'units', label: 'Units', type: 'select', value: car.units ?? Object.keys(SYSTEMS)[0], options: Object.keys(SYSTEMS) },
            { name: 'people', label: 'People who share the cost', type: 'number', optional: true, check: positive },
          ],
          submit({ distance, use, price, units, people = 1 }, { store }) {
            store.set('car', { use, price, units })
            const [unit, used] = SYSTEMS[units]
            const fuel = used(distance, use)
            return {
              list: [
                row('One way', fuel * price, `${fuel.toFixed(1)} ${unit} of fuel`),
                row('There and back', fuel * price * 2, `${(fuel * 2).toFixed(1)} ${unit} of fuel`),
                ...(people > 1 ? [row('Each, one way', (fuel * price) / people), row('Each, there and back', (fuel * price * 2) / people)] : []),
              ],
            }
          },
        }
      },
    },
  ],
}

export const demo = 'fuel cost'
export const tests = [
  { item: 0, then: [{ submit: { distance: 250, use: 6.4, price: 1.75, people: 4 }, rows: 4, first: '28.00', shows: ['16.0 L', '56.00', '7.00', '14.00'], stores: { car: { use: 6.4, price: 1.75 } }, preview: true }, { pick: 1, copies: '56.00' }] },
  { store: { car: { use: 30, price: 3.5, units: 'miles, US mpg, price per gallon' } }, item: 0, then: { submit: { distance: 120 }, rows: 2, first: '14.00', shows: '4.0 gal' } },
  { item: 0, then: { submit: { distance: 100, use: 50, price: 1.4, units: 'miles, UK mpg, price per liter' }, first: '12.73', shows: '9.1 L' } },
  { item: 0, then: { submit: { distance: 100, use: 0, price: 1 }, shows: 'above 0' } },
]
