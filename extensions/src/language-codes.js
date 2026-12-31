// ISO 639-1, then the last letter of ISO 639-2, or all three in capitals when they start differently.
const CODES = 'aarabkaeAVEafrakaamhanARGaraasmavaaymazebakbelbgBULbisbmBAMbnBENbodbrebsBOScatceCHEchacoscrecsCEScuCHUcvCHVcymdandeudvDIVdzoeeEWEellengeoEPOesSPAetESTeusfasffFULfinfjFIJfoFAOfrafyFRYgaGLEgdGLAglggnGRNgujgvGLVhauhebhinhoHMOhrvhtHAThunhyehzHERiaINAidINDieILEigIBOiiiikIPKioIDOislitaiuIKUjaJPNjvJAVkatkgKONkikkjKUAkkKAZklKALkmKHMknKANkorkrKAUksKASkurkvKOMkwCORkyKIRlatlbLTZlgLUGlimlnLINloLAOltLITlublvLAVmgMLGmhMAHmiMRImkdmlMALmnMONmrMARmsamtMLTmyanaunbNOBndenepngNDOnldnnonornrNBLnvNAVnyaociojiomORMoriosspanpiPLIplPOLpsPUSptPORquermROHrnRUNronrusrwKINsanscSRDsdSNDseSMEsgSAGsinskSLKslvsmosnasomsqisrpsswstSOTsunsvSWEswatamteltgkthatirtkTUKtlTGLtnTSNtontrTURtsottTATtwityTAHugUIGukrurduzbvenvievolwaWLNwolxhoyidyorzaZHAzhozul'
// Chrome has no names for these, and calls tl Filipino and tw Akan.
const NAMES = 'aaAfar|abAbkhazian|aeAvestan|avAvaric|baBashkir|biBislama|boTibetan|ceChechen|chChamorro|crCree|cuChurch Slavic|cvChuvash|dzDzongkha|ffFula|fjFijian|gvManx|hoHiri Motu|hzHerero|ieInterlingue|iiSichuan Yi|ikInupiaq|ioIdo|iuInuktitut|kgKongo|kiKikuyu|kjKuanyama|klKalaallisut|krKanuri|ksKashmiri|kvKomi|kwCornish|liLimburgish|luLuba-Katanga|mhMarshallese|naNauru|ndNorth Ndebele|ngNdonga|nrSouth Ndebele|nvNavajo|ojOjibwa|osOssetic|piPali|rnRundi|scSardinian|seNorthern Sami|sgSango|ssSwati|tlTagalog|twTwi|tyTahitian|veVenda|voVolapük|zaZhuang'.split('|')
// Some languages have a second three-letter code, from their English name.
const LIBRARY = 'botib cscze cywel deger elgre eubaq faper frfre hyarm isice kageo mimao mkmac msmay mybur nldut rorum skslo sqalb zhchi'
const OTHER = {
  bn: 'Bengali', ca: 'Valencian', dv: 'Maldivian', es: 'Castilian', fa: 'Farsi', ff: 'Fulah', ga: 'Gaelic', kl: 'Greenlandic', nl: 'Flemish', nv: 'Navaho', ny: 'Chichewa Chewa', or: 'Oriya', pa: 'Panjabi', ro: 'Moldovan', si: 'Sinhalese',
  ug: 'Uighur', zh: 'Mandarin Cantonese',
}

const rows = () => {
  const names = new Intl.DisplayNames('en', { type: 'language' })
  return [...CODES.matchAll(/([a-z]{2})([a-z]|[A-Z]{3})/g)].map(([, two, rest]) => {
    const three = rest[1] ? rest.toLowerCase() : two + rest
    const title = NAMES.find((n) => n.startsWith(two))?.slice(2) ?? names.of(two)
    const own = Intl.DisplayNames.supportedLocalesOf(two)[0] ? new Intl.DisplayNames(two, { type: 'language' }).of(two) : title
    const library = LIBRARY.split(' ').find((l) => l.startsWith(two))?.slice(2)
    return {
      title,
      subtitle: own === title ? '' : own,
      icon: 'language',
      hint: `${two}  ${three}${library ? ` or ${library}` : ''}`,
      keywords: [two, three, library ?? '', OTHER[two] ?? ''],
      copy: two,
      actions: [{ title: `Copy ${three}`, icon: 'copy', run: () => ({ copy: three }) }],
    }
  }).sort((a, b) => a.title.localeCompare(b.title))
}

export default {
  id: 'language-codes',
  title: 'Language Codes',
  about: 'Look up ISO 639 codes of languages, with two and three letters and their own names.',
  icon: 'language',
  tags: ['Knowledge'],
  items: [
    {
      title: 'Language Codes',
      keywords: ['iso 639', 'locale', 'lang', 'hreflang', 'i18n'],
      run: () => ({ title: 'Language Codes', placeholder: 'Language or code', empty: 'No language with this name or code', list: rows() }),
    },
  ],
}

export const demo = 'language codes'
export const tests = [
  { item: 0, type: 'norwegian', preview: true, rows: 3, shows: ['no  nor', 'nb  nob', 'nn  nno'] },
  { item: 0, rows: 183, first: 'Abkhazian', then: [{ type: 'german', rows: 1, shows: ['Deutsch', 'de  deu or ger'] }, { enter: true, copies: 'de' }] },
  { item: 0, type: '日本語', rows: 1, first: 'Japanese', then: { action: 'Copy jpn', copies: 'jpn' } },
  { item: 0, type: 'tagalog', rows: 1, shows: 'tl  tgl' },
  { item: 0, type: 'farsi', first: 'Persian', shows: 'fa  fas or per' },
  { item: 0, type: 'zul', first: 'Zulu' },
  { item: 0, type: 'klingon', rows: 0, shows: 'No language' },
]
