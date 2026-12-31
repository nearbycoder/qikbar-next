/** Countries and the length of their numbers, from the IBAN registry. */
const LENGTHS = 'AD24AE23AL28AT20AZ28BA20BE16BG22BH22BI27BR29BY28CH21CR22CY28CZ24DE22DJ27DK18DO28EE20EG29ES24FI18FK18FO18FR27GB22GE22GI23GL18GR27GT28HN28HR21HU28IE22IL23IQ23IS26IT27JO30KW30KZ20LB28LC32LI21LT20LU20LV21LY25MC27MD24ME22MK19MN20MR27MT31MU30NI28NL18NO15OM23PK24PL28PS29PT25QA29RO24RS22RU33SA24SC31SD18SE24SI19SK24SM27SO23ST25SV28TL23TN24TR26UA29VA22VG24XK20YE30'

export default {
  id: 'iban-check',
  title: 'IBAN Check',
  about: 'Find typing mistakes in a bank account number (IBAN). It is not stored or sent.',
  icon: 'building',
  tags: ['Money'],
  items: [
    {
      title: 'Check an IBAN',
      keywords: ['bank', 'account number', 'validate', 'sepa', 'format', 'verify'],
      args: [{ name: 'iban', placeholder: 'DE89 3704 0044 0532 0130 00' }],
      run({ args }) {
        const iban = args.iban.replace(/^iban\b|[\s.:-]/gi, '').toUpperCase()
        if (!/^[A-Z]{2}\d\d[A-Z\d]{8,30}$/.test(iban)) throw new Error('An IBAN starts with two letters and two digits, such as DE89')
        const code = iban.slice(0, 2)
        const length = +(LENGTHS.match(`${code}(\\d\\d)`)?.[1] ?? 0)
        if (!length) throw new Error(`${code} is not a country that uses IBANs`)
        const country = new Intl.DisplayNames(undefined, { type: 'region' }).of(code)
        if (iban.length !== length) throw new Error(`An IBAN from ${country} has ${length} characters, this one has ${iban.length}`)
        // The first four characters go to the end and letters become 10 to 35. The rest of dividing by 97 is then 1.
        const digits = (iban.slice(4) + iban.slice(0, 4)).replace(/[A-Z]/g, (c) => parseInt(c, 36))
        if (BigInt(digits) % 97n !== 1n) throw new Error('A character is wrong or two are swapped: the check digits don’t fit')
        const spaced = iban.replace(/.{4}(?=.)/g, '$& ')
        return {
          title: 'No Typing Mistakes Found',
          list: [
            { id: 'spaced', title: spaced, hint: country, subtitle: 'For people. Whether the account exists, only the bank knows.', icon: 'check', copy: spaced },
            { id: 'compact', title: iban, subtitle: 'For forms and software', icon: 'copy', copy: iban },
          ],
        }
      },
    },
  ],
}

export const demo = 'iban'
export const tests = [
  { item: 0, args: { iban: 'gb82 west 1234 5698 7654 32' }, rows: 2, first: 'GB82 WEST 1234 5698 7654 32', shows: 'United Kingdom', then: { pick: 1, copies: 'GB82WEST12345698765432' } },
  { item: 0, args: { iban: 'IBAN: DE89-3704-0044-0532-0130-00' }, first: 'DE89 3704 0044 0532 0130 00', shows: 'Germany' },
  { item: 0, args: { iban: 'NO93 8601 1117 947' }, first: 'NO93 8601 1117 947' },
  { item: 0, args: { iban: 'DE89 3704 0044 0532 0310 00' }, fails: 'two are swapped' },
  { item: 0, args: { iban: 'DE89 3704 0044 0532 0130 0' }, fails: 'An IBAN from Germany has 22 characters, this one has 21' },
  { item: 0, args: { iban: 'US12 3456 7890 1234' }, fails: 'US is not a country that uses IBANs' },
  { item: 0, args: { iban: '1234567890' }, fails: 'starts with two letters' },
]
