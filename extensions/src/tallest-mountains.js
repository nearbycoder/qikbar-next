// Name, meters, where it is, first climbed. The first fourteen are all that are above 8,000 m.
const MOUNTAINS =
  'Mount Everest,8849,Nepal and China,1953|K2,8611,Pakistan and China,1954|Kangchenjunga,8586,Nepal and India,1955|Lhotse,8516,Nepal and China,1956|Makalu,8485,Nepal and China,1955|Cho Oyu,8188,Nepal and China,1954|Dhaulagiri,8167,Nepal,1960|Manaslu,8163,Nepal,1956|Nanga Parbat,8126,Pakistan,1953|Annapurna,8091,Nepal,1950|Gasherbrum I,8080,Pakistan and China,1958|Broad Peak,8051,Pakistan and China,1957|Gasherbrum II,8035,Pakistan and China,1956|Shishapangma,8027,China,1964|Aconcagua,6961,Argentina; highest in South America,1897|Ojos del Salado,6893,Argentina and Chile; highest volcano,1937|Huascarán,6768,Peru|Chimborazo,6263,Ecuador; farthest from the center of the Earth,1880|Denali,6190,Alaska; highest in North America,1913|Mount Logan,5959,Canada,1925|Cotopaxi,5897,Ecuador,1872|Kilimanjaro,5895,Tanzania; highest in Africa,1889|Elbrus,5642,Russia; highest in Europe,1874|Pico de Orizaba,5636,Mexico,1848|Mount Kenya,5199,Kenya,1899|Mount Ararat,5137,Turkey,1829|Vinson,4892,Antarctica; highest there,1966|Puncak Jaya,4884,Indonesia; highest in Oceania,1962|Mont Blanc,4807,France and Italy; highest in the Alps,1786|Dufourspitze (Monte Rosa),4634,Switzerland,1855|Matterhorn,4478,Switzerland and Italy,1865|Mount Whitney,4421,California; highest in the lower 48 states,1873|Mount Rainier,4392,Washington state,1870|Mauna Kea,4207,Hawaii; tallest from its base on the sea floor|Toubkal,4167,Morocco,1923|Kinabalu,4095,Malaysia|Eiger,3967,Switzerland,1858|Grossglockner,3798,Austria,1800|Mount Fuji,3776,Japan|Aoraki / Mount Cook,3724,New Zealand,1894|Teide,3715,Spain (Tenerife)|Mulhacén,3479,Spain|Zugspitze,2962,Germany and Austria,1820|Mount Olympus,2918,Greece,1913|Triglav,2864,Slovenia,1778|Rysy,2501,Poland and Slovakia|Galdhøpiggen,2469,Norway; highest in Scandinavia,1850|Kosciuszko,2228,Australia; highest on its mainland|Ben Nevis,1345,Scotland; highest in the United Kingdom|Snowdon (Yr Wyddfa),1085,Wales|Table Mountain,1085,South Africa|Carrauntoohil,1039,Ireland'

const number = (n) => Math.round(n).toLocaleString('en')

export default {
  id: 'tallest-mountains',
  title: 'Tallest Mountains',
  about: 'Heights of the highest and best-known mountains, in meters and feet.',
  icon: '⛰️',
  tags: ['Knowledge'],
  items: [
    {
      title: 'Tallest Mountains',
      keywords: ['highest', 'peak', 'height', 'elevation', 'everest', 'summit', '8000'],
      run: () => ({
        title: 'Mountains',
        placeholder: 'Mountain or country',
        empty: 'That mountain is not in this list',
        list: MOUNTAINS.split('|').map((line) => {
          const [title, m, place, year] = line.split(',')
          const height = `${number(m)} m, ${number(m / 0.3048)} ft`
          return { title, subtitle: place.replace(';', ',') + (year ? `, first climbed in ${year}` : ''), icon: '⛰️', hint: height, copy: `${title}: ${height}` }
        }),
      }),
    },
  ],
}

export const demo = 'tallest mountains'
export const tests = [
  { item: 0, rows: 52, first: 'Mount Everest', shows: ['8,849 m, 29,032 ft', 'first climbed in 1953'], then: { enter: true, copies: 'Mount Everest: 8,849 m, 29,032 ft' } },
  { item: 0, type: 'africa', shows: ['Kilimanjaro', '5,895 m, 19,341 ft'] },
  // 4,807.47 m in the survey of autumn 2026.
  { item: 0, type: 'mont blanc', shows: '4,807 m, 15,771 ft' },
  { item: 0, type: 'k2', first: 'K2', shows: '28,251 ft' },
  { item: 0, check: ({ rows }) => rows.every((r, i, all) => !i || parseInt(all[i - 1].hint.replace(',', '')) >= parseInt(r.hint.replace(',', ''))) },
  { item: 0, type: 'mount doom', rows: 0, shows: 'not in this list' },
]
