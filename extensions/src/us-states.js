// Code, name, capital, and the year it joined the union.
const STATES =
  'ALAlabama,Montgomery,1819|AKAlaska,Juneau,1959|AZArizona,Phoenix,1912|ARArkansas,Little Rock,1836|CACalifornia,Sacramento,1850|COColorado,Denver,1876|CTConnecticut,Hartford,1788|DEDelaware,Dover,1787|FLFlorida,Tallahassee,1845|GAGeorgia,Atlanta,1788|HIHawaii,Honolulu,1959|IDIdaho,Boise,1890|ILIllinois,Springfield,1818|INIndiana,Indianapolis,1816|IAIowa,Des Moines,1846|KSKansas,Topeka,1861|KYKentucky,Frankfort,1792|LALouisiana,Baton Rouge,1812|MEMaine,Augusta,1820|MDMaryland,Annapolis,1788|MAMassachusetts,Boston,1788|MIMichigan,Lansing,1837|MNMinnesota,Saint Paul,1858|MSMississippi,Jackson,1817|MOMissouri,Jefferson City,1821|MTMontana,Helena,1889|NENebraska,Lincoln,1867|NVNevada,Carson City,1864|NHNew Hampshire,Concord,1788|NJNew Jersey,Trenton,1787|NMNew Mexico,Santa Fe,1912|NYNew York,Albany,1788|NCNorth Carolina,Raleigh,1789|NDNorth Dakota,Bismarck,1889|OHOhio,Columbus,1803|OKOklahoma,Oklahoma City,1907|OROregon,Salem,1859|PAPennsylvania,Harrisburg,1787|RIRhode Island,Providence,1790|SCSouth Carolina,Columbia,1788|SDSouth Dakota,Pierre,1889|TNTennessee,Nashville,1796|TXTexas,Austin,1845|UTUtah,Salt Lake City,1896|VTVermont,Montpelier,1791|VAVirginia,Richmond,1788|WAWashington,Olympia,1889|WVWest Virginia,Charleston,1863|WIWisconsin,Madison,1848|WYWyoming,Cheyenne,1890'
const OTHERS = 'DCDistrict of Columbia,Washington|ASAmerican Samoa,Pago Pago|GUGuam,Hagåtña|MPNorthern Mariana Islands,Saipan|PRPuerto Rico,San Juan|VIU.S. Virgin Islands,Charlotte Amalie'

const rows = [STATES, OTHERS].flatMap((all, other) =>
  all.split('|').map((line) => {
    const [name, capital, year] = line.slice(2).split(',')
    return {
      title: name,
      subtitle: capital + (year ? `, state since ${year}` : ''),
      icon: 'map',
      hint: line.slice(0, 2),
      section: other ? 'Not states' : 'States',
      keywords: [line.slice(0, 2)],
      copy: line.slice(0, 2),
      actions: [{ title: 'Copy Capital', icon: 'copy', run: () => ({ copy: capital }) }],
    }
  }),
)

export default {
  id: 'us-states',
  title: 'US States',
  about: 'Find the abbreviation and capital of every US state and territory.',
  icon: 'map',
  tags: ['Knowledge'],
  items: [
    {
      title: 'US States',
      keywords: ['abbreviation', 'postal code', 'capital', 'usps', 'territories', 'america'],
      run: () => ({ title: 'US States', placeholder: 'State, abbreviation or capital', empty: 'No state by that name', list: rows }),
    },
  ],
}

export const demo = 'us states'
export const tests = [
  { item: 0, rows: 56, first: 'Alabama', then: [{ type: 'kentucky', rows: 1, shows: ['Frankfort, state since 1792', 'KY'] }, { enter: true, copies: 'KY' }] },
  { item: 0, type: 'sacramento', rows: 1, first: 'California', then: { action: 'Capital', copies: 'Sacramento' } },
  { item: 0, type: 'puerto', rows: 1, shows: ['Not states', 'PR'] },
  { item: 0, type: 'ontario', rows: 0, shows: 'No state' },
]
