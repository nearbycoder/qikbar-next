/** Brand, how its numbers start and how long they are. The first that fits wins. */
const BRANDS = [
  ['American Express', /^3[47]/, /^15$/],
  ['Diners Club', /^3(0[0-5]|095|[689])/, /^1[4-9]$/],
  ['JCB', /^35(2[89]|[3-8])/, /^1[6-9]$/],
  ['Mastercard', /^(5[1-5]|2(22[1-9]|2[3-9]|[3-6]|7[01]|720))/, /^16$/],
  ['Mir', /^220[0-4]/, /^1[6-9]$/],
  ['Discover', /^6(011|4[4-9]|5)/, /^1[6-9]$/],
  ['RuPay', /^(60|8[12]|508)/, /^1[6-9]$/],
  ['UnionPay', /^62/, /^1[6-9]$/],
  ['Visa', /^4/, /^1[369]$/],
  ['Maestro', /^(50|5[6-9]|6)/, /^1[2-9]$/],
]

/** Luhn: every second digit from the right counts double. */
const luhn = (digits) => [...digits].reverse().reduce((sum, d, i) => sum + (i % 2 ? (d * 2 > 9 ? d * 2 - 9 : d * 2) : +d), 0) % 10 === 0

export default {
  id: 'card-number-check',
  title: 'Card Number Check',
  about: 'Find typing mistakes in a card number and see its brand. It is not stored or sent.',
  icon: 'card',
  tags: ['Money'],
  items: [
    {
      title: 'Check a Card Number',
      keywords: ['credit', 'debit', 'luhn', 'visa', 'mastercard', 'validate', 'payment'],
      args: [{ name: 'number', placeholder: '4111 1111 1111 1111' }],
      run({ args }) {
        const digits = args.number.replace(/[\s-]/g, '')
        if (!/^\d{12,19}$/.test(digits)) throw new Error('Enter the 12 to 19 digits of a card number')
        const [brand = 'Card', , length = /./] = BRANDS.find((b) => b[1].test(digits)) ?? []
        if (!length.test(digits.length)) throw new Error(`Too few or too many digits: ${brand} numbers don’t have ${digits.length}`)
        if (!luhn(digits)) throw new Error('A digit is wrong or two are swapped: the check digit doesn’t fit')
        return { toast: `No typing mistakes found: ${brand} ending in ${digits.slice(-4)}. Only the bank knows if it works.` }
      },
    },
  ],
}

export const demo = 'card number'
export const tests = [
  { item: 0, args: { number: '4111 1111 1111 1111' }, shows: 'Visa ending in 1111', hides: '4111', closed: true },
  { item: 0, args: { number: '378282246310005' }, shows: 'American Express ending in 0005' },
  { item: 0, args: { number: '5555-5555-5555-4444' }, shows: 'Mastercard' },
  { item: 0, args: { number: '2223003122003222' }, shows: 'Mastercard' },
  { item: 0, args: { number: '6011111111111117' }, shows: 'Discover' },
  { item: 0, args: { number: '3530111333300000' }, shows: 'JCB' },
  { item: 0, args: { number: '2200 0000 0000 0004' }, shows: 'Mir' },
  { item: 0, args: { number: '6070 0000 0000 0002' }, shows: 'RuPay' },
  { item: 0, args: { number: '30569309025904' }, shows: 'Diners Club' },
  { item: 0, args: { number: '4111 1111 1111 1112' }, fails: 'A digit is wrong' },
  { item: 0, args: { number: '4111 1111 1111 11' }, fails: 'Visa numbers don’t have 14' },
  { item: 0, args: { number: '4111' }, fails: '12 to 19 digits' },
]
