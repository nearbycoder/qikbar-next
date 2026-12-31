// Name with the rivers it is measured through, kilometers, where it ends, countries from source to mouth.
const RIVERS =
  'Nile,6650,Mediterranean Sea,Burundi; Rwanda; Uganda; Ethiopia; South Sudan; Sudan; Egypt|Amazon,6400,Atlantic Ocean,Peru; Colombia; Brazil|Yangtze,6300,East China Sea,China|Mississippi–Missouri,6275,Gulf of Mexico,United States|Yenisei–Angara–Selenga,5539,Kara Sea,Mongolia; Russia|Yellow River,5464,Bohai Sea,China|Ob–Irtysh,5410,Gulf of Ob,China; Kazakhstan; Russia|Paraná–Río de la Plata,4880,Atlantic Ocean,Brazil; Paraguay; Argentina; Uruguay|Congo,4700,Atlantic Ocean,Zambia; DR Congo; Republic of the Congo; Angola|Amur–Argun,4444,Sea of Okhotsk,China; Russia|Lena,4400,Laptev Sea,Russia|Mekong,4350,South China Sea,China; Myanmar; Laos; Thailand; Cambodia; Vietnam|Mackenzie–Peace,4241,Beaufort Sea,Canada|Niger,4200,Gulf of Guinea,Guinea; Mali; Niger; Benin; Nigeria|Brahmaputra,3969,Ganges,China; India; Bangladesh|Murray–Darling,3672,Southern Ocean,Australia|Volga,3531,Caspian Sea,Russia|Yukon,3185,Bering Sea,Canada; United States|Indus,3180,Arabian Sea,China; India; Pakistan|Rio Grande,3051,Gulf of Mexico,United States; Mexico|Danube,2850,Black Sea,Germany; Austria; Slovakia; Hungary; Croatia; Serbia; Romania; Bulgaria; Moldova; Ukraine|Euphrates,2800,Persian Gulf,Turkey; Syria; Iraq|Zambezi,2574,Indian Ocean,Zambia; Angola; Namibia; Botswana; Zimbabwe; Mozambique|Ganges,2525,Bay of Bengal,India; Bangladesh|Colorado,2334,Gulf of California,United States; Mexico|Dnieper,2201,Black Sea,Russia; Belarus; Ukraine|Orinoco,2140,Atlantic Ocean,Colombia; Venezuela|Tigris,1900,Persian Gulf,Turkey; Syria; Iraq|Don,1870,Sea of Azov,Russia|Rhine,1230,North Sea,Switzerland; Liechtenstein; Austria; Germany; France; Netherlands|Elbe,1112,North Sea,Czechia; Germany|Vistula,1047,Baltic Sea,Poland|Tagus,1007,Atlantic Ocean,Spain; Portugal|Loire,1006,Atlantic Ocean,France|Ebro,930,Mediterranean Sea,Spain|Rhône,814,Mediterranean Sea,Switzerland; France|Seine,777,English Channel,France|Po,652,Adriatic Sea,Italy|Tiber,406,Tyrrhenian Sea,Italy|Shannon,360,Atlantic Ocean,Ireland|Severn,354,Bristol Channel,Wales; England|Thames,346,North Sea,England|Jordan,251,Dead Sea,Israel; Jordan; West Bank'

const number = (n) => Math.round(n).toLocaleString('en')

export default {
  id: 'longest-rivers',
  title: 'Longest Rivers',
  about: 'About how long the best-known rivers are, where they flow and where they end.',
  icon: 'map',
  tags: ['Knowledge'],
  items: [
    {
      title: 'Longest Rivers',
      keywords: ['river', 'length', 'nile', 'amazon', 'geography', 'stream'],
      run: () => ({
        title: 'Rivers',
        placeholder: 'River, country or sea',
        empty: 'That river is not in this list',
        list: RIVERS.split('|').map((line) => {
          const [title, km, end, countries] = line.split(',')
          // Sources differ by a few percent, because it is hard to say where a river begins.
          const length = `${number(km)} km, ${number(km / 1.609344)} mi`
          return { title, subtitle: `${end}, from ${countries.replace(/;/g, ',')}`, icon: 'map', keywords: [title.replace(/–/g, '-')], hint: length, copy: `${title}: about ${length}` }
        }),
      }),
    },
  ],
}

export const demo = 'longest rivers'
export const tests = [
  { item: 0, rows: 43, first: 'Nile', shows: ['6,650 km, 4,132 mi', 'Mediterranean Sea, from Burundi'], then: { enter: true, copies: 'Nile: about 6,650 km, 4,132 mi' } },
  { item: 0, type: 'north sea', rows: 3, shows: ['Rhine', 'Elbe', 'Thames'] },
  { item: 0, type: 'murray-darling', rows: 1 },
  { item: 0, type: 'bulgaria', rows: 1, first: 'Danube' },
  { item: 0, type: 'missouri', first: 'Mississippi–Missouri', shows: '3,899 mi' },
  { item: 0, check: ({ rows }) => rows.every((r, i, all) => !i || r.hint.match(/[\d,]+/)[0].replace(',', '') - all[i - 1].hint.match(/[\d,]+/)[0].replace(',', '') <= 0) },
  { item: 0, type: 'styx', rows: 0, shows: 'not in this list' },
]
