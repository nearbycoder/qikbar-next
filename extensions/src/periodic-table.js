// Name and standard atomic weight (CIAAW, abridged). A whole number is the mass number IUPAC prints for an element without one (table of May 2022).
// The symbol is written in capitals inside the name, or after a colon.
const ELEMENTS =
 'Hydrogen1.008HElium4.0026LIthium6.94BEryllium9.0122Boron10.81Carbon12.011Nitrogen14.007Oxygen15.999Fluorine18.998NEon20.18Sodium:Na22.99MaGnesium24.305ALuminum26.982SIlicon28.085Phosphorus30.974Sulfur32.06ChLorine35.45ARgon39.95Potassium:K39.098CAlcium40.078SCandium44.956TItanium47.867Vanadium50.942ChRomium51.996MaNganese54.938Iron:Fe55.845CObalt58.933NIckel58.693Copper:Cu63.546ZiNc65.38GAllium69.723GErmanium72.63ArSenic74.922SElenium78.971BRomine79.904KRypton83.798RuBidium85.468StRontium87.62Yttrium88.906ZiRconium91.222NioBium92.906MOlybdenum95.95TeChnetium97RUthenium101.07RHodium102.91PallaDium106.42Silver:Ag107.87CaDmium112.41INdium114.82Tin:Sn118.71Antimony:Sb121.76TEllurium127.6Iodine126.9XEnon131.29CeSium132.91BArium137.33LAnthanum138.91CErium140.12PRaseodymium140.91NeoDymium144.24ProMethium145SaMarium150.36EUropium151.96GaDolinium157.25TerBium158.93DYsprosium162.5HOlmium164.93ERbium167.26ThuliuM168.93YtterBium173.05LUtetium174.97HaFnium178.49TAntalum180.95Tungsten:W183.84RhEnium186.21OSmium190.23IRidium192.22PlaTinum195.08Gold:Au196.97Mercury:Hg200.59ThaLlium204.38Lead:Pb207.2BIsmuth208.98POlonium209AsTatine210RadoN222FRancium223RAdium226ACtinium227THorium232.04ProtActinium231.04Uranium238.03NePtunium237PlUtonium244AMericium243CuriuM247BerKelium247CaliFornium251EinSteinium252FerMium257MenDelevium258NObelium259LawRencium262RutherFordium267DuBnium268SeaborGium269BoHrium270HaSsium269MeiTnerium277DarmStadtium281RoentGenium282CoperNicium285NiHonium286FLerovium290MosCovium290LiVermorium293TenneSsine294OGanesson294'
const NOBLE = [0, 2, 10, 18, 36, 54, 86, 118]
const FAMILY = { 1: 'alkali metal', 2: 'alkaline earth metal', 17: 'halogen', 18: 'noble gas' }
const OTHER = { Al: 'aluminium', Cs: 'caesium', S: 'sulphur' }

function row(text, i) {
  const [, name, latin, mass] = text.match(/([a-z]+):?(\D*)(.+)/i)
  const title = name[0] + name.slice(1).toLowerCase()
  const symbol = latin || name[0] + name.slice(1).replace(/[a-z]/g, '').toLowerCase()
  const z = i + 1
  const period = NOBLE.findIndex((n) => n >= z)
  const left = NOBLE[period] - z
  // Counted from the noble gas on the right; the first two columns are counted from the left.
  const fromLeft = z - NOBLE[period - 1]
  const inner = left > 14 && fromLeft > 2 && period > 5
  const group = fromLeft < 3 && z !== 2 ? fromLeft : 18 - left
  const family = inner ? (period < 7 ? 'lanthanide' : 'actinide') : z === 1 || 'CNOPSeS'.includes(symbol) ? 'nonmetal' : FAMILY[group]
  return {
    title,
    subtitle: `${z}, ${inner ? '' : `group ${group}, `}period ${period}${family ? ', ' + family : ''}`,
    hint: `${symbol}  ${mass.includes('.') ? mass : `[${mass}]`}`,
    icon: 'atom',
    keywords: [symbol, OTHER[symbol] ?? ''],
    copy: mass,
    actions: [
      { title: 'Copy Symbol', icon: 'copy', run: () => ({ copy: symbol }) },
      { title: 'Read on Wikipedia', icon: 'external', run: (ctx) => ctx.go(`https://en.wikipedia.org/wiki/${title === 'Mercury' ? 'Mercury_(element)' : title}`) },
    ],
  }
}

export default {
  id: 'periodic-table',
  title: 'Periodic Table',
  about: 'All 118 elements with symbol, number, atomic mass, group and period.',
  icon: 'atom',
  tags: ['Science'],
  items: [
    {
      title: 'Periodic Table',
      keywords: ['elements', 'chemistry', 'atomic mass', 'atomic number', 'symbol'],
      run: () => ({ title: 'Periodic Table', placeholder: 'Name, symbol, number or family', empty: 'No such element', list: ELEMENTS.match(/\D+[\d.]+/g).map(row) }),
    },
  ],
}

export const demo = 'periodic table'
const find = (type, first, shows) => ({ item: 0, type, first, shows })
export const tests = [
  { item: 0, rows: 118, first: 'Hydrogen', then: { type: 'fe iron', rows: 1, shows: ['26, group 8, period 4', 'Fe  55.845'] } },
  { item: 0, type: 'gold', then: [{ pick: 'Gold', copies: '196.97' }] },
  { item: 0, type: 'gold', then: { action: 'Copy Symbol', copies: 'Au' } },
  { item: 0, type: 'mercury', then: { action: 'Wikipedia', opens: 'https://en.wikipedia.org/wiki/Mercury_(element)' } },
  { item: 0, type: 'noble', rows: 7, shows: ['Helium', 'Oganesson', '2, group 18, period 1', '118, group 18, period 7'] },
  { item: 0, type: 'halogen', rows: 6, shows: ['17, group 17, period 3'] },
  { item: 0, type: 'group 1, alkali', rows: 6, first: 'Lithium', shows: 'Francium' },
  { item: 0, type: 'lanthanide', rows: 15, first: 'Lanthanum', check: ({ rows }) => rows[14].title === 'Lutetium' },
  { item: 0, type: 'actinide', rows: 15, first: 'Actinium', check: ({ rows }) => rows[14].title === 'Lawrencium' },
  find('boron', 'Boron', '5, group 13, period 2'),
  find('scandium', 'Scandium', '21, group 3, period 4'),
  find('hafnium', 'Hafnium', '72, group 4, period 6'),
  find('barium', 'Barium', '56, group 2, period 6'),
  find('copernicium', 'Copernicium', ['112, group 12, period 7', '[285]']),
  find('aluminium', 'Aluminum', '13, group 13'),
  find('moscovium', 'Moscovium', '[290]'),
  { item: 0, type: 'nonmetal', rows: 7, first: 'Hydrogen', shows: ['34, group 16', '6, group 14'] },
  { item: 0, type: 'unobtainium', rows: 0, shows: 'No such element' },
]
