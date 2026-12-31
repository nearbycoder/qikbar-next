// Country and calling code. Codes in +1 and +7 include the digits that tell the countries apart.
const CODES = 'US1CA1AC247AD376AE971AF93AG1268AI1264AL355AM374AO244AR54AS1684AT43AU61AW297AX358AZ994BA387BB1246BD880BE32BF226BG359BH973BI257BJ229BL590BM1441BN673BO591BQ599BR55BS1242BT975BW267BY375BZ501CC61CD243CF236CG242CH41CI225CK682CL56CM237CN86CO57CR506CU53CV238CW599CX61CY357CZ420DE49DJ253DK45DM1767DO1809DO1829DO1849DZ213EC593EE372EG20EH212ER291ES34ET251FI358FJ679FK500FM691FO298FR33GA241GB44GD1473GE995GF594GG44GH233GI350GL299GM220GN224GP590GQ240GR30GT502GU1671GW245GY592HK852HN504HR385HT509HU36ID62IE353IL972IM44IN91IO246IQ964IR98IS354IT39JE44JM1876JM1658JO962JP81KE254KG996KH855KI686KM269KN1869KP850KR82KW965KY1345KZ76KZ77LA856LB961LC1758LI423LK94LR231LS266LT370LU352LV371LY218MA212MC377MD373ME382MF590MG261MH692MK389ML223MM95MN976MO853MP1670MQ596MR222MS1664MT356MU230MV960MW265MX52MY60MZ258NA264NC687NE227NF672NG234NI505NL31NO47NP977NR674NU683NZ64OM968PA507PE51PF689PG675PH63PK92PL48PM508PR1787PR1939PS970PT351PW680PY595QA974RE262RO40RS381RU7RW250SA966SB677SC248SD249SE46SG65SH290SI386SJ47SK421SL232SM378SN221SO252SR597SS211ST239SV503SX1721SY963SZ268TA290TC1649TD235TG228TH66TJ992TK690TL670TM993TN216TO676TR90TT1868TV688TW886TZ255UA380UG256UY598UZ998VA39VC1784VE58VG1284VI1340VN84VU678WF681WS685XK383YE967YT262ZA27ZM260ZW263'
const OTHER = { AE: 'UAE', CI: 'Ivory Coast', CZ: 'Czech Republic', GB: 'UK Great Britain England', KR: 'Korea', NL: 'Holland', TR: 'Turkey', US: 'USA America' }

function countries() {
  const names = new Intl.DisplayNames('en', { type: 'region' })
  const all = {}
  for (const [, id, code] of CODES.matchAll(/(\D\D)(\d+)/g)) (all[id] ??= []).push(code)
  return Object.entries(all).map(([id, codes]) => ({
    codes,
    title: names.of(id),
    hint: codes.map((c) => '+' + c.replace(/^([17])(?=\d)/, '$1 ')).join(', '),
    icon: String.fromCodePoint(...[...id].map((c) => c.charCodeAt(0) + 127397)),
    keywords: [id, OTHER[id] ?? '', names.of(id).replace(/’/g, "'"), ...codes, ...codes.map((c) => '+' + c)],
    // Kazakhstan shares +7 with Russia: the 6 or 7 after it belongs to the number.
    copy: '+' + (id === 'KZ' ? 7 : codes[0]),
  }))
}
const row = ({ codes, ...r }) => r

export default {
  id: 'calling-codes',
  title: 'Calling Codes',
  about: 'Find a country’s phone code, or the country a number comes from.',
  icon: 'phone',
  tags: ['Knowledge'],
  items: [
    {
      title: 'Country Calling Codes',
      keywords: ['phone prefix', 'dialing code', 'international', 'telephone', 'area code'],
      run: () => ({ title: 'Calling Codes', placeholder: 'Country or code', empty: 'No country with this name or code', list: countries().map(row).sort((a, b) => a.title.localeCompare(b.title)) }),
    },
  ],
  sources: [
    {
      title: 'Phone number from',
      match: /^\+\d[\d ()]{0,18}$/,
      top: true,
      search(query) {
        const digits = query.replace(/\D/g, '')
        const all = countries()
        // The longest code the number starts with, and codes that may still follow.
        const fit = Math.max(...all.flatMap((c) => c.codes).filter((c) => digits.startsWith(c)).map((c) => c.length))
        return all.filter((c) => c.codes.some((x) => x.startsWith(digits) || (x.length === fit && digits.startsWith(x)))).map(row)
      },
    },
  ],
}

export const demo = '+49'
export const tests = [
  { query: '+49', rows: 1, first: 'Germany', then: { pick: 0, copies: '+49' } },
  { query: '+44 7911 123456', first: 'United Kingdom', shows: 'Guernsey' },
  { query: '+1 (809) 555 0123', rows: 1, first: 'Dominican Republic', shows: '+1 809, +1 829, +1 849' },
  { query: '+1 212 555 0123', rows: 2, first: 'United States', shows: 'Canada' },
  { query: '+7 701 000 0000', rows: 1, first: 'Kazakhstan', shows: '+7 6, +7 7', then: { pick: 0, copies: '+7' } },
  { query: '+999', rows: 0 },
  { query: '49', rows: 0 },
  { query: '+5 - 3', rows: 0 },
  { item: 0, rows: 245, then: [{ type: 'japan', rows: 1, shows: '+81' }, { enter: true, copies: '+81' }] },
  { item: 0, type: '+353', rows: 1, first: 'Ireland' },
  { item: 0, type: 'moon', rows: 0, shows: 'No country' },
]
