// 512 short words of four letters, so each one adds 9 bits.
const WORDS = (
  'ableacidacreagedalsoamidarchareaarmyatomauntautoawayaxisbabybackbakebaldballbandbankbarnbasebathbeadbeambeanbearbeefbellbeltbendbikebirdbiteblogblueboatbodyboldboltbonebookbootbornbossbothbowlbragbrimbulbbulkbumpbushbusybuzzcafecagecakecalfcallcalmcampcapecardcarecartcasecashcastcavecellchatchefchinchipcityclanclapclawclayclipclubcluecoalcoatcodecoincoldconecookcoolcordcorecorkcorncostcozycrabcrew' +
  'cropcrowcubecuffcurlcutedartdashdatadawndeckdeepdeerdeskdialdicedietdimedishdivedockdomedoordosedovedowndrumduckduneduskdustdutyeachearneasteasyechoedgeeditepicexamexitfacefactfadefairfallfamefarmfastfawnfernfilmfindfirefirmfishfiveflagflatfleaflipflowfoamfoldfolkfoodforkformfortfourfoxyfreefrogfuelfullfundgaingalagamegategeargiftgirlgivegladglowgluegoalgoatgoldgolfgonggoodgowngrabgraygridgringrip' +
  'growgulfhairhalfhallhandharphawkhazeheapheatherbherohikehillhinthiveholdhomehoodhookhopehornhosthourhugehushiconideainchirisironitemjadejazzjeanjoinjokejumpjunejunkjuryjustkalekeenkeepkickkindkingkitekiwikneeknobknotlacelakelamblamplandlanelatelavalawnleadleafleftlenslilylimelinelinklionlistloafloanlockloftlogolonglooploudlucklunglynxmailmainmakemallmanymapsmaskmazemealmeltmenumildmilkmindmintmoat' +
  'moonmoremossmothmovemuchmythnailnamenavynearneatnecknestnewsnextniceninenodenoonnosenoteoathoatsovalovenoverowlspackpagepalmparkpartpasspastpathpeakpearpierpinepinkpipeplanplayplotplugplumpluspoempoetpolepolopondponypoolposepostpumppurepushquizraceraftrailrainramprarereadreedreefrestricerichrideringriperiseroadroarroberockroleroofroomrootroperoserubyrulerushsafesagesailsaltsamesandsavesealseatseed' +
  'selfshedshipshoeshopshowsignsilksingsinksizeskipslabslimslowsnapsnowsoapsocksofasoftsoilsoldsolosongsoupspinspotstarstaystemstepstirstopsuitsurfswanswayswimtacotailtaletalltanktapetaxiteamtenttermtesttextthintidetidytiletimetinytoadtofutonetooltowntraptraytreetrimtriptruetubetunaturntusktwigtwinunituponusedvasevastveilveryvestviewvinevisavotewagewalkwallwarmwashwavewellwestwhipwidewildwindwingwise' +
  'wolfwoodwoolwordworkyardyarnyearyogazerozonezoom'
).match(/..../g)

const JOIN = { 'With dashes': '-', 'With spaces': ' ', 'Capitals and a digit': '' }

export default {
  id: 'passphrase-words',
  title: 'Passphrase Generator',
  about: 'Make a passphrase of random words that is easy to remember and type.',
  icon: 'key',
  tags: ['Text'],
  items: [
    {
      title: 'Generate Passphrase',
      keywords: ['password', 'words', 'memorable', 'diceware', 'secret', 'random'],
      args: [
        { name: 'count', placeholder: 'Words (6, or 8 for a main password)', type: 'number', optional: true },
        { name: 'style', options: Object.keys(JOIN), optional: true },
      ],
      run({ args: { count, style } }) {
        const n = Number(count || 6)
        if (!(n >= 4 && n <= 20 && n % 1 === 0)) throw new Error('Choose 4 to 20 words')
        const [digit, ...random] = crypto.getRandomValues(new Uint16Array(n + 1))
        const words = random.map((r) => WORDS[r % 512])
        const plain = JOIN[style] ?? '-'
        return {
          copy: plain ? words.join(plain) : words.map((w) => w[0].toUpperCase() + w.slice(1)).join('') + (digit % 10),
          toast: `Passphrase copied, ${n * 9} bits of randomness`,
        }
      },
    },
  ],
}

export const demo = 'passphrase'
export const tests = [
  { item: 0, copies: /^[a-z]{4}(-[a-z]{4}){5}$/, shows: '54 bits' },
  { item: 0, args: { count: 8, style: 'With spaces' }, copies: /^[a-z]{4}( [a-z]{4}){7}$/, shows: '72 bits' },
  { item: 0, args: { count: 4, style: 'Capitals and a digit' }, copies: /^([A-Z][a-z]{3}){4}\d$/ },
  { name: 'words differ', item: 0, args: { count: 20 }, copies: (t) => new Set(t.split('-')).size > 15 },
  { item: 0, args: { count: 3 }, fails: 'Choose 4 to 20 words' },
]
