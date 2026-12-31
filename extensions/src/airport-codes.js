// Country, then code and name of its airports.
const AIRPORTS =
  'US:ATL Atlanta,BOS Boston,BWI Baltimore,CLT Charlotte,ORD Chicago O’Hare,MDW Chicago Midway,DFW Dallas/Fort Worth,DEN Denver,DTW Detroit,FLL Fort Lauderdale,HNL Honolulu,IAH Houston Intercontinental,LAS Las Vegas,LAX Los Angeles,MIA Miami,MSP Minneapolis,BNA Nashville,MSY New Orleans,JFK New York JFK,LGA New York LaGuardia,EWR Newark,MCO Orlando,PHL Philadelphia,PHX Phoenix,PDX Portland,SLC Salt Lake City,SAN San Diego,SFO San Francisco,SJC San Jose,SEA Seattle,STL St. Louis,TPA Tampa,AUS Austin,DCA Washington Reagan,IAD Washington Dulles,ANC Anchorage,SAT San Antonio|CA:YYZ Toronto Pearson,YVR Vancouver,YUL Montreal,YYC Calgary,YEG Edmonton,YOW Ottawa|MX:MEX Mexico City,CUN Cancún,GDL Guadalajara,SJD Los Cabos|GB:LHR London Heathrow,LGW London Gatwick,STN London Stansted,LTN London Luton,LCY London City,MAN Manchester,EDI Edinburgh,GLA Glasgow,BHX Birmingham,BRS Bristol,BFS Belfast|IE:DUB Dublin|FR:CDG Paris Charles de Gaulle,ORY Paris Orly,NCE Nice,LYS Lyon,MRS Marseille,TLS Toulouse|DE:FRA Frankfurt,MUC Munich,BER Berlin,DUS Düsseldorf,HAM Hamburg,CGN Cologne/Bonn,STR Stuttgart|NL:AMS Amsterdam|BE:BRU Brussels|LU:LUX Luxembourg|CH:ZRH Zurich,GVA Geneva|AT:VIE Vienna|ES:MAD Madrid,BCN Barcelona,PMI Palma de Mallorca,AGP Málaga,ALC Alicante,VLC Valencia,LPA Gran Canaria,TFS Tenerife South,IBZ Ibiza|PT:LIS Lisbon,OPO Porto,FNC Funchal|IT:FCO Rome Fiumicino,MXP Milan Malpensa,LIN Milan Linate,BGY Milan Bergamo,VCE Venice,NAP Naples,BLQ Bologna,CTA Catania|GR:ATH Athens,SKG Thessaloniki,HER Heraklion|TR:IST Istanbul,SAW Istanbul Sabiha Gökçen,AYT Antalya|DK:CPH Copenhagen|SE:ARN Stockholm Arlanda|NO:OSL Oslo|FI:HEL Helsinki|IS:KEF Reykjavik Keflavik|PL:WAW Warsaw,KRK Kraków|CZ:PRG Prague|HU:BUD Budapest|RO:OTP Bucharest|BG:SOF Sofia|RS:BEG Belgrade|HR:ZAG Zagreb,DBV Dubrovnik|EE:TLL Tallinn|LV:RIX Riga|LT:VNO Vilnius|MT:MLA Malta|CY:LCA Larnaca|RU:SVO Moscow Sheremetyevo,LED Saint Petersburg|AE:DXB Dubai,AUH Abu Dhabi|QA:DOH Doha|SA:RUH Riyadh,JED Jeddah|IL:TLV Tel Aviv|JO:AMM Amman|IN:DEL Delhi,BOM Mumbai,BLR Bengaluru,HYD Hyderabad,MAA Chennai|LK:CMB Colombo|MV:MLE Malé|NP:KTM Kathmandu|CN:PEK Beijing Capital,PKX Beijing Daxing,PVG Shanghai Pudong,CAN Guangzhou,CTU Chengdu Shuangliu,XIY Xi’an|HK:HKG Hong Kong|TW:TPE Taipei Taoyuan|JP:HND Tokyo Haneda,NRT Tokyo Narita,KIX Osaka Kansai,FUK Fukuoka,CTS Sapporo|KR:ICN Seoul Incheon,GMP Seoul Gimpo|SG:SIN Singapore|MY:KUL Kuala Lumpur|TH:BKK Bangkok Suvarnabhumi,DMK Bangkok Don Mueang,HKT Phuket,CNX Chiang Mai|VN:SGN Ho Chi Minh City,HAN Hanoi|ID:CGK Jakarta,DPS Bali|PH:MNL Manila|AU:SYD Sydney,MEL Melbourne,BNE Brisbane,PER Perth,ADL Adelaide|NZ:AKL Auckland,CHC Christchurch,WLG Wellington,ZQN Queenstown|EG:CAI Cairo|MA:CMN Casablanca,RAK Marrakesh|KE:NBO Nairobi|ET:ADD Addis Ababa|NG:LOS Lagos|ZA:JNB Johannesburg,CPT Cape Town|MU:MRU Mauritius|BR:GRU São Paulo Guarulhos,GIG Rio de Janeiro Galeão,BSB Brasília|AR:EZE Buenos Aires Ezeiza|CL:SCL Santiago|PE:LIM Lima|CO:BOG Bogotá|EC:UIO Quito|PA:PTY Panama City|CR:SJO San José|CU:HAV Havana|DO:PUJ Punta Cana|PR:SJU San Juan'

const rows = () => {
  const names = new Intl.DisplayNames('en', { type: 'region' })
  return AIRPORTS.split('|').flatMap((line) => {
    const [country, all] = line.split(':')
    return all.split(',').map((airport) => {
      const code = airport.slice(0, 3)
      const name = airport.slice(4)
      return {
        id: code,
        title: name,
        subtitle: names.of(country),
        icon: 'plane',
        hint: code,
        // Accents are optional when searching, and ’ is hard to type.
        keywords: [code, name.normalize('NFD').replace(/\p{M}/gu, '').replace('’', "'")],
        copy: code,
        actions: [{ title: 'Open in Maps', icon: 'map', run: (ctx) => ctx.go(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} airport ${code}`)}`) }],
      }
    })
  })
}

export default {
  id: 'airport-codes',
  title: 'Airport Codes',
  about: 'Find the IATA code of 197 large airports, or the airport behind a code.',
  icon: 'plane',
  tags: ['Knowledge'],
  items: [
    {
      title: 'Airport Codes',
      keywords: ['iata', 'flight', 'travel', 'city'],
      run: () => ({ title: 'Airports', placeholder: 'City, country or code', empty: 'Not among the 197 airports in this list', list: rows() }),
    },
  ],
}

export const demo = 'airport codes'
export const tests = [
  { item: 0, rows: 197, then: [{ type: 'heathrow', rows: 1, first: 'London Heathrow', shows: ['LHR', 'United Kingdom'] }, { enter: true, copies: 'LHR' }] },
  { item: 0, type: 'tokyo', rows: 2, shows: ['HND', 'NRT'] },
  { item: 0, type: "o'hare", rows: 1, shows: 'ORD' },
  { item: 0, type: 'YUL', first: 'Montreal' },
  { item: 0, type: 'sao paulo', rows: 1, first: 'São Paulo Guarulhos', then: { action: 'Maps', opens: 'https://www.google.com/maps/search/?api=1&query=S%C3%A3o%20Paulo%20Guarulhos%20airport%20GRU' } },
  { item: 0, type: 'atlantis', rows: 0, shows: 'Not among the 197' },
  { item: 0, type: 'london', min: 3, shows: ['LHR', 'LGW'], preview: true },
]
