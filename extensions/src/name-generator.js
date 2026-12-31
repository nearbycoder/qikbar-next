const words = (text) => text.split(' ')
const FIRST = words('Ada Amara Arlo Cyrus Elio Farid Freya Hana Hugo Ines Kofi Leo Milo Nico Noor Petra Rafael Rosa Samir Theo Tilda Uma Vera Yuki Zane')
const LAST = words('Alvarez Bennett Chen Costa Farrow Grant Hale Ito Kaya Lind Moreau Novak Okafor Park Quinn Santos Sharma Tanaka Vance Walsh Winters Zeller')
const ADJECTIVES = words('amber bold brave bright clever cosmic daring electric golden hidden jolly lunar mellow nimble polar rapid silent silver swift velvet wandering wise')
const NOUNS = words('anchor badger breeze comet ember falcon heron lantern lynx meadow orchid otter panda pine raven river sparrow thunder willow')
const STARTS = words('Ash Brack Cold East Elder Fern Glen Hart Iron Kings Moss North Oak Raven Silver Stone Thorn White Wolf')
const ENDS = words('barrow bridge brook by combe field ford gate haven hollow mill mouth ridge ton well wick worth')

const pick = (list) => list[Math.floor(Math.random() * list.length)]
const KINDS = {
  People: () => `${pick(FIRST)} ${pick(LAST)}`,
  Projects: () => `${pick(ADJECTIVES)}-${pick(NOUNS)}`,
  Places: () => pick(STARTS) + pick(ENDS),
}

function view(kind) {
  const names = new Set()
  while (names.size < 200) names.add(KINDS[kind]())
  return {
    title: `Names for ${kind}`,
    placeholder: 'Starts with',
    empty: 'No name starts with that. Try one or two letters',
    wait: 0,
    list: (query) =>
      [...names].filter((n) => n.toLowerCase().startsWith(query.trim().toLowerCase())).slice(0, 30).map((title) => ({ title, icon: { People: 'user', Projects: 'folder', Places: 'place' }[kind], copy: title })),
    actions: [{ title: 'New Names', icon: 'refresh', run: (ctx) => (ctx.render(view(kind)), false) }],
  }
}

export default {
  id: 'name-generator',
  title: 'Name Generator',
  about: 'Invent names for people, projects and places in a story or a game.',
  icon: 'sparkles',
  tags: ['Fun'],
  items: [
    {
      title: 'Generate Names',
      keywords: ['character', 'codename', 'town', 'random', 'fantasy', 'people', 'projects', 'places'],
      args: [{ name: 'kind', options: Object.keys(KINDS) }],
      run: ({ args }) => view(args.kind),
    },
  ],
}

export const demo = 'generate names'
export const tests = [
  { item: 0, args: { kind: 'Projects' }, rows: 30, first: /^[a-z]+-[a-z]+$/, preview: true },
  { item: 0, rows: 30, first: /^[A-Z][a-z]+ [A-Z][a-z]+$/, then: { pick: 0, copies: /^[A-Z][a-z]+ [A-Z][a-z]+$/ } },
  { item: 0, args: { kind: 'Projects' }, type: 'S', min: 5, check: ({ rows }) => rows.every((r) => /^s[a-z]+-[a-z]+$/.test(r.title)) },
  { item: 0, args: { kind: 'Places' }, first: /^[A-Z][a-z]+$/, then: { action: 'New Names', rows: 30, closed: false } },
  { item: 0, type: 'xx', rows: 0, shows: 'No name starts with that' },
]
