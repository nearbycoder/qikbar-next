// ISO 3166-1: two letters, the third letter or all three when they differ, and the number.
const CODES = 'ADAND020AEARE784AFG004AGATG028AIA660ALB008AMARM051AOAGO024AQATA010ARG032ASM016ATAUT040AUS036AWABW533AXALA248AZE031BABIH070BBBRB052BDBGD050BEL056BFA854BGR100BHR048BIBDI108BJBEN204BLM652BMU060BNBRN096BOL068BQBES535BRA076BSBHS044BTN064BVT074BWA072BYBLR112BZBLZ084CAN124CCK166CDCOD180CFCAF140CGCOG178CHE756CIV384CKCOK184CLCHL152CMR120CNCHN156COL170CRI188CUB192CVCPV132CWCUW531CXR162CYP196CZE203DEU276DJI262DKDNK208DMA212DOM214DZA012ECU218EEEST233EGY818EHESH732ERI232ESP724ETH231FIN246FJI242FKFLK238FMFSM583FOFRO234FRA250GAB266GBR826GDGRD308GEO268GFGUF254GGY831GHA288GIB292GLGRL304GMB270GNGIN324GPGLP312GQGNQ226GRC300GSSGS239GTM320GUM316GWGNB624GYGUY328HKG344HMD334HND340HRV191HTI332HUN348IDN360IEIRL372ILISR376IMN833IND356IOT086IQIRQ368IRN364ISL352ITA380JEY832JMJAM388JOR400JPN392KEN404KGZ417KHM116KIR296KMCOM174KNA659KPPRK408KRKOR410KWT414KYCYM136KZKAZ398LAO418LBN422LCA662LIE438LKA144LRLBR430LSO426LTU440LUX442LVA428LYLBY434MAR504MCO492MDA498MEMNE499MFMAF663MGMDG450MHL584MKD807MLI466MMR104MNG496MOMAC446MPMNP580MQMTQ474MRT478MSR500MTMLT470MUS480MVMDV462MWI454MXMEX484MYS458MZMOZ508NAM516NCL540NER562NFK574NGA566NIC558NLD528NOR578NPL524NRU520NUNIU570NZL554OMN512PAN591PER604PFPYF258PGPNG598PHL608PKPAK586PLPOL616PMSPM666PNPCN612PRI630PSE275PTPRT620PWPLW585PYPRY600QAT634REU638ROU642RSSRB688RUS643RWA646SAU682SBSLB090SCSYC690SDN729SESWE752SGP702SHN654SISVN705SJM744SKSVK703SLE694SMR674SNSEN686SOM706SRSUR740SSD728STP678SVSLV222SXM534SYR760SZSWZ748TCA796TDTCD148TFATF260TGO768THA764TJK762TKL772TLS626TMTKM795TNTUN788TON776TRTUR792TTO780TVTUV798TWN158TZA834UAUKR804UGA800UMI581USA840UYURY858UZB860VAT336VCT670VEN862VGB092VIR850VNM704VUT548WFWLF876WSM882YEM887YTMYT175ZAF710ZMB894ZWE716'
const OTHER = {
  AE: 'UAE', BN: 'Brunei Darussalam', CD: 'DR Congo DRC', CG: 'Republic of the Congo', CI: 'Ivory Coast', CV: 'Cabo Verde', CZ: 'Czech Republic', FM: 'Micronesia', GB: 'UK Great Britain England Scotland Wales Northern Ireland',
  KP: 'DPRK', KR: 'Republic of Korea', MM: 'Burma', NL: 'Holland', PS: 'Palestine', SZ: 'Swaziland', TL: 'East Timor', TR: 'Turkey', US: 'USA America', VA: 'Holy See',
}

const rows = () => {
  const names = new Intl.DisplayNames('en', { type: 'region' })
  return [...CODES.matchAll(/(..)(\D+)(\d+)/g)].map(([, a2, rest, number]) => {
    const a3 = rest[1] ? rest : a2 + rest
    const name = names.of(a2)
    const copy = (title, text) => ({ title, icon: 'copy', run: () => ({ copy: text }) })
    return {
      title: name,
      icon: 'flag',
      hint: `${a2}  ${a3}  ${number}`,
      keywords: [a2, a3, number, OTHER[a2] ?? '', name.replace('&', 'and').replace('St.', 'Saint').replace(/’/g, "'")],
      copy: a2,
      actions: [copy(`Copy ${a3}`, a3), copy(`Copy ${number}`, number)],
    }
  }).sort((a, b) => a.title.localeCompare(b.title))
}

export default {
  id: 'country-codes',
  title: 'Country Codes',
  about: 'Look up ISO 3166 codes: two letters, three letters and the number of every country.',
  icon: 'globe',
  tags: ['Knowledge'],
  items: [
    {
      title: 'Country Codes',
      keywords: ['iso 3166', 'alpha-2', 'alpha-3', 'numeric', 'nation'],
      run: () => ({ title: 'Country Codes', placeholder: 'Country or code', empty: 'No country with this name or code', list: rows() }),
    },
  ],
}

export const demo = 'country codes'
export const tests = [
  { item: 0, rows: 249, first: 'Afghanistan', then: [{ type: 'germany', rows: 1, shows: 'DE  DEU  276' }, { enter: true, copies: 'DE' }] },
  { item: 0, type: 'CHE', shows: 'Switzerland', then: { select: 'Switzerland', action: 'Copy CHE', copies: 'CHE' } },
  { item: 0, type: '840', first: 'United States', then: { action: 'Copy 840', copies: '840' } },
  { item: 0, type: 'ivory coast', rows: 1, shows: 'CI  CIV  384' },
  { item: 0, type: 'Trinidad and Tobago', rows: 1, shows: 'TT  TTO  780' },
  { item: 0, type: 'Atlantis', rows: 0, shows: 'No country' },
]
