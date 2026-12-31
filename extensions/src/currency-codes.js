/** Active codes of ISO 4217 by the number of decimals, without fund and metal codes. */
const CODES = {
  2: 'AEDAFNALLAMDAOAARSAUDAWGAZNBAMBBDBDTBMDBNDBOBBRLBSDBTNBWPBYNBZDCADCDFCHFCNYCOPCRCCUPCVECZKDKKDOPDZDEGPERNETBEURFJDFKPGBPGELGHSGIPGMDGTQGYDHKDHNLHTGHUFIDRILSINRIRRJMDKESKGSKHRKPWKYDKZTLAKLBPLKRLRDLSLMADMDLMGAMKDMMKMNTMOPMRUMURMVRMWKMXNMYRMZNNADNGNNIONOKNPRNZDPABPENPGKPHPPKRPLNQARRONRSDRUBSARSBDSCRSDGSEKSGDSHPSLESOSSRDSSPSTNSVCSYPSZLTHBTJSTMTTOPTRYTTDTWDTZSUAHUSDUYUUZSVEDVESWSTXCDXCGYERZARZMWZWG',
  0: 'BIFCLPDJFGNFISKJPYKMFKRWPYGRWFUGXVNDVUVXAFXOFXPF',
  3: 'BHDIQDJODKWDLYDOMRTND',
}
/** Countries that a code does not start with. */
const MORE = { EUR: 'ATBEBGCYDEEEESFIFRGRHRIEITLTLULVMTNLPTSISKADMCSMVAMEXKGFGPMQREYTAX', USD: 'ECPRSVPAHTTLFMMHPWGUVIVGASMPTCBQ', AUD: 'KINRTV', NZD: 'CKNU', GBP: 'JEGGIM', INR: 'BT', ZAR: 'LSNA', CHF: 'LI', XCD: 'AGDMGDKNLCVCAIMS', XCG: 'CWSX', XAF: 'CMCFCGGAGQTD', XOF: 'BJBFCIGWMLNESNTG', XPF: 'NCPFWF', DKK: 'FOGL', ILS: 'PS' }

const list = () => {
  const name = (type) => new Intl.DisplayNames(undefined, { type })
  const region = name('region')
  const currency = name('currency')
  return Object.entries(CODES)
    .flatMap(([digits, codes]) =>
      codes.match(/.../g).map((code) => {
        const symbol = new Intl.NumberFormat(undefined, { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol' }).formatToParts(0).find((p) => p.type === 'currency').value
        const places = ((code[0] === 'X' ? '' : code.slice(0, 2)) + (MORE[code] ?? '')).match(/../g)
        return {
          title: code,
          subtitle: `${currency.of(code)}, ${digits > 0 ? digits : 'no'} decimals`,
          hint: symbol === code ? undefined : symbol,
          icon: code[0] === 'X' ? 'globe' : String.fromCodePoint(...[...code.slice(0, 2)].map((c) => c.charCodeAt() + 127397)),
          keywords: [symbol, ...places.map((p) => region.of(p))],
          copy: code,
          actions: [{ title: 'Copy Symbol', icon: 'copy', run: () => ({ copy: symbol }) }],
        }
      }),
    )
    .sort((a, b) => (a.title < b.title ? -1 : 1))
}

export default {
  id: 'currency-codes',
  title: 'Currency Codes',
  about: 'Look up the code, symbol and decimals of every currency by name or country.',
  icon: 'dollar',
  tags: ['Money'],
  items: [
    {
      title: 'Currency Codes',
      keywords: ['iso 4217', 'symbol', 'money', 'country'],
      run: () => ({ title: 'Currency Codes', placeholder: 'A country, currency or symbol', empty: 'No such currency', list: list() }),
    },
  ],
}

export const demo = 'currency codes'
export const tests = [
  { item: 0, rows: 155, first: 'AED', then: [{ type: 'switzerland', rows: 1, first: 'CHF', shows: 'Swiss Franc, 2 decimals' }, { type: 'yen', first: 'JPY', shows: 'no decimals' }, { action: 'Symbol', copies: '¥' }] },
  { item: 0, type: 'senegal', first: 'XOF', then: { pick: 0, copies: 'XOF' } },
  { item: 0, type: 'kuwait', shows: '3 decimals' },
  { item: 0, type: 'germany', first: 'EUR' },
  { item: 0, type: 'monaco', rows: 1, first: 'EUR' },
  { item: 0, type: 'tuvalu', rows: 1, first: 'AUD' },
  { item: 0, type: 'atlantis', rows: 0, shows: 'No such currency' },
  { item: 0, type: 'dollar', first: 'AUD', shows: 'Canadian Dollar', preview: true },
]
