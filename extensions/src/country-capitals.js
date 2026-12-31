const CAPITALS = 'ADAndorra la Vella|AEAbu Dhabi|AFKabul|AGSt. John’s|ALTirana|AMYerevan|AOLuanda|ARBuenos Aires|ATVienna|AUCanberra|AZBaku|BASarajevo|BBBridgetown|BDDhaka|BEBrussels|BFOuagadougou|BGSofia|BHManama|BIGitega|BJPorto-Novo|BNBandar Seri Begawan|BOSucre|BRBrasília|BSNassau|BTThimphu|BWGaborone|BYMinsk|BZBelmopan|CAOttawa|CDKinshasa|CFBangui|CGBrazzaville|CHBern|CIYamoussoukro|CLSantiago|CMYaoundé|CNBeijing|COBogotá|CRSan José|CUHavana|CVPraia|CYNicosia|CZPrague|DEBerlin|DJDjibouti|DKCopenhagen|DMRoseau|DOSanto Domingo|DZAlgiers|ECQuito|EETallinn|EGCairo|ERAsmara|ESMadrid|ETAddis Ababa|FIHelsinki|FJSuva|FMPalikir|FRParis|GALibreville|GBLondon|GDSt. George’s|GETbilisi|GHAccra|GMBanjul|GNConakry|GQCiudad de la Paz|GRAthens|GTGuatemala City|GWBissau|GYGeorgetown|HNTegucigalpa|HRZagreb|HTPort-au-Prince|HUBudapest|IDJakarta|IEDublin|ILJerusalem|INNew Delhi|IQBaghdad|IRTehran|ISReykjavik|ITRome|JMKingston|JOAmman|JPTokyo|KENairobi|KGBishkek|KHPhnom Penh|KISouth Tarawa|KMMoroni|KNBasseterre|KPPyongyang|KRSeoul|KWKuwait City|KZAstana|LAVientiane|LBBeirut|LCCastries|LIVaduz|LKColombo|LRMonrovia|LSMaseru|LTVilnius|LULuxembourg|LVRiga|LYTripoli|MARabat|MCMonaco|MDChișinău|MEPodgorica|MGAntananarivo|MHMajuro|MKSkopje|MLBamako|MMNaypyidaw|MNUlaanbaatar|MRNouakchott|MTValletta|MUPort Louis|MVMalé|MWLilongwe|MXMexico City|MYKuala Lumpur|MZMaputo|NAWindhoek|NENiamey|NGAbuja|NIManagua|NLAmsterdam|NOOslo|NPKathmandu|NRYaren|NZWellington|OMMuscat|PAPanama City|PELima|PGPort Moresby|PHManila|PKIslamabad|PLWarsaw|PSRamallah|PTLisbon|PWNgerulmud|PYAsunción|QADoha|ROBucharest|RSBelgrade|RUMoscow|RWKigali|SARiyadh|SBHoniara|SCVictoria|SDKhartoum|SEStockholm|SGSingapore|SILjubljana|SKBratislava|SLFreetown|SMSan Marino|SNDakar|SOMogadishu|SRParamaribo|SSJuba|STSão Tomé|SVSan Salvador|SYDamascus|SZMbabane|TDN’Djamena|TGLomé|THBangkok|TJDushanbe|TLDili|TMAshgabat|TNTunis|TONuku’alofa|TRAnkara|TTPort of Spain|TVFunafuti|TWTaipei|TZDodoma|UAKyiv|UGKampala|USWashington, D.C.|UYMontevideo|UZTashkent|VAVatican City|VCKingstown|VECaracas|VNHanoi|VUPort Vila|WSApia|XKPristina|YESanaa|ZAPretoria|ZMLusaka|ZWHarare'
// @ is short for “The government sits in”.
const NOTES = {
  BJ: '@Cotonou', BO: '@La Paz', CI: '@Abidjan', GQ: 'Malabo until 2026', ID: 'Nusantara is to follow', IL: 'Most embassies are in Tel Aviv', LK: 'Parliament sits in Kotte',
  MY: '@Putrajaya', NL: '@The Hague', NR: 'Nauru has no official capital', PS: 'Seat of government; East Jerusalem is claimed', SZ: 'Parliament sits in Lobamba', ZA: 'Parliament sits in Cape Town, the appeal court in Bloemfontein',
}
const OTHER = { AE: 'UAE', CD: 'DR Congo Democratic Republic of the Congo', CG: 'Republic of the Congo', CI: 'Ivory Coast', CV: 'Cabo Verde', CZ: 'Czech Republic', GB: 'UK Great Britain England', MM: 'Burma', NL: 'Holland', SZ: 'Swaziland', TL: 'East Timor', TR: 'Turkey', US: 'USA United States of America' }
const QUERY = /^(?:what(?: is|'s|’s) )?(?:the )?capital(?: city)? of (?:the )?([^?]+)\??$/i

/** Words without accents and signs, a space around each. */
const plain = (s) => ` ${s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[a-z]+/g)?.join(' ')} `
const rows = () => {
  const names = new Intl.DisplayNames('en', { type: 'region' })
  return [...CAPITALS.matchAll(/(..)([^|]+)\|?/g)].map(([, code, capital]) => {
    const country = names.of(code)
    return {
      title: country,
      subtitle: capital + (NOTES[code] ? `. ${NOTES[code].replace('@', 'The government sits in ')}.` : ''),
      icon: String.fromCodePoint(...[...code].map((c) => c.charCodeAt(0) + 127397)),
      keywords: [plain([country, country.replace('&', 'and').replace('St.', 'Saint'), capital, OTHER[code]].join()), capital.replace('’', "'")],
      copy: capital,
    }
  }).sort((a, b) => a.title.localeCompare(b.title))
}

export default {
  id: 'country-capitals',
  title: 'Country Capitals',
  about: 'Find the capital of any country, or the country of any capital.',
  icon: 'globe',
  tags: ['Knowledge'],
  items: [
    {
      title: 'Country Capitals',
      keywords: ['capital of', 'city', 'geography', 'nations'],
      run: () => ({ title: 'Capitals', placeholder: 'Country or capital', empty: 'No country or capital by that name', list: rows() }),
    },
  ],
  sources: [
    {
      title: 'Capital',
      match: QUERY,
      top: true,
      limit: 3,
      search(query) {
        const q = plain(query.match(QUERY)[1])
        const has = (word) => rows().filter((r) => r.keywords[0].includes(word))
        // Whole words first: UK is not Ukraine. Then names that start with it: Guinea before Papua New Guinea.
        return (has(q)[0] ? has(q) : has(q.trimEnd()))
          .sort((a, b) => b.keywords[0].startsWith(q) - a.keywords[0].startsWith(q))
          .map((r) => ({ ...r, title: r.copy, subtitle: r.subtitle.replace(r.copy, r.title) }))
      },
    },
  ],
}

export const demo = 'capital of australia'
export const tests = [
  { query: 'capital of australia', rows: 1, first: 'Canberra', then: { pick: 0, copies: 'Canberra' } },
  { query: "What's the capital of the Netherlands?", first: 'Amsterdam', shows: 'Netherlands. The government sits in The Hague.' },
  { query: 'capital of guinea', first: 'Conakry' },
  { query: 'capital of turkey', rows: 1, first: 'Ankara' },
  { query: 'capital of the UK', rows: 1, first: 'London' },
  { query: 'capital of usa', rows: 1, first: 'Washington, D.C.' },
  { query: 'capital of the United States of America', rows: 1 },
  { query: 'capital of Bosnia and Herzegovina', first: 'Sarajevo' },
  { query: 'capital of saint lucia', rows: 1, first: 'Castries' },
  { query: 'capital of st lucia', rows: 1, first: 'Castries' },
  { query: 'capital of côte d\'ivoire', rows: 1, first: 'Yamoussoukro' },
  { query: 'capital of niger', rows: 1, first: 'Niamey' },
  { query: 'capital of germ', first: 'Berlin' },
  { query: 'capital of 42', rows: 0 },
  { query: 'capital of narnia', rows: 0 },
  { query: 'capital gains', rows: 0 },
  { item: 0, rows: 197, first: 'Afghanistan', then: [{ type: 'bogota', rows: 1, first: 'Colombia', shows: 'Bogotá' }, { enter: true, copies: 'Bogotá' }] },
  { item: 0, type: "st. john's", rows: 1, first: 'Antigua & Barbuda' },
  { item: 0, type: 'saint lucia', rows: 1, shows: 'Castries' },
  { item: 0, type: 'Gotham', rows: 0, shows: 'No country or capital' },
]
