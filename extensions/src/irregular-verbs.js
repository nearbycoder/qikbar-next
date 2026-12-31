// Base form, past, past participle when it differs.
const VERBS =
  'arise arose arisen|awake awoke awoken|be was/were been|bear bore borne|beat beat beaten|become became become|begin began begun|bend bent|bet bet|bind bound|bite bit bitten|bleed bled|blow blew blown|break broke broken|breed bred|bring brought|broadcast broadcast|build built|burn burned/burnt|burst burst|buy bought|cast cast|catch caught|choose chose chosen|cling clung|come came come|cost cost|creep crept|cut cut|deal dealt|dig dug|do did done|draw drew drawn|dream dreamed/dreamt|drink drank drunk|drive drove driven|eat ate eaten|fall fell fallen|feed fed|feel felt|fight fought|find found|flee fled|fling flung|fly flew flown|forbid forbade forbidden|forecast forecast|foresee foresaw foreseen|forget forgot forgotten|forgive forgave forgiven|freeze froze frozen|get got got/gotten|give gave given|go went gone|grind ground|grow grew grown|hang hung|have had|hear heard|hide hid hidden|hit hit|hold held|hurt hurt|keep kept|kneel knelt/kneeled|know knew known|lay laid|lead led|lean leaned/leant|leap leaped/leapt|learn learned/learnt|leave left|lend lent|let let|lie lay lain|light lit/lighted|lose lost|make made|mean meant|meet met|mistake mistook mistaken|mow mowed mowed/mown|overcome overcame overcome|pay paid|prove proved proved/proven|put put|quit quit|read read|ride rode ridden|ring rang rung|rise rose risen|run ran run|saw sawed sawed/sawn|say said|see saw seen|seek sought|sell sold|send sent|set set|sew sewed sewn/sewed|shake shook shaken|shed shed|shine shone/shined|shoot shot|show showed shown|shrink shrank shrunk|shut shut|sing sang sung|sink sank sunk|sit sat|sleep slept|slide slid|sling slung|slit slit|smell smelled/smelt|sow sowed sown/sowed|speak spoke spoken|speed sped/speeded|spell spelled/spelt|spend spent|spill spilled/spilt|spin spun|spit spat/spit|split split|spoil spoiled/spoilt|spread spread|spring sprang sprung|stand stood|steal stole stolen|stick stuck|sting stung|stink stank stunk|stride strode stridden|strike struck|string strung|strive strove/strived striven/strived|swear swore sworn|sweep swept|swell swelled swollen/swelled|swim swam swum|swing swung|take took taken|teach taught|tear tore torn|tell told|think thought|throw threw thrown|thrust thrust|tread trod trodden|understand understood|undertake undertook undertaken|undo undid undone|upset upset|wake woke woken|wear wore worn|weave wove woven|weep wept|win won|wind wound|withdraw withdrew withdrawn|write wrote written'

const NOTES = { get: 'gotten is American', lie: 'to rest; to tell lies is lie, lied, lied', hang: 'for a person: hanged', read: 'the past sounds like “red”', shine: 'shined for polishing', lay: 'to put down' }

export default {
  id: 'irregular-verbs',
  title: 'Irregular Verbs',
  about: 'Look up the past and past participle of irregular English verbs from any form.',
  icon: 'book',
  tags: ['Language'],
  items: [
    {
      title: 'Irregular Verbs',
      keywords: ['past tense', 'participle', 'english', 'grammar', 'conjugation'],
      run: () => ({
        title: 'Irregular Verbs',
        placeholder: 'Any form, such as “go” or “sung”',
        empty: 'Not in the list. It is probably regular: add -ed.',
        wait: 0,
        list(query) {
          const q = query.trim().toLowerCase().replace(/^to /, '')
          const verbs = VERBS.split('|').map((line) => line.split(' '))
          const found = verbs.filter((forms) => forms.some((f) => f.split('/').some((w) => w.startsWith(q))))
          // Overtake goes like take, and rebuild like build.
          const [, start, rest] = q.match(/^(?!relay)(over|under|with|mis|fore|out|up|un|re)(.{3,})$/) ?? []
          return (found[0] || !rest ? found : verbs.filter((forms) => forms.join('/').split('/').includes(rest)).map((forms) => forms.map((f) => start + f.replace(/\//g, '/' + start))))
            // An exact form comes first.
            .sort((a, b) => b.join('/').split('/').includes(q) - a.join('/').split('/').includes(q))
            .map(([base, past, participle = past]) => {
              const title = `${base}, ${past}, ${participle}`.replace(/\//g, ' or ')
              return { title, subtitle: NOTES[base] ?? '', icon: 'book', copy: title }
            })
        },
      }),
    },
  ],
}

export const demo = 'irregular verbs'
export const tests = [
  { item: 0, type: 'go', first: 'go, went, gone', then: { enter: true, copies: 'go, went, gone' } },
  { item: 0, type: 'sung', rows: 1, first: 'sing, sang, sung' },
  { item: 0, type: 'saw', shows: ['see, saw, seen', 'saw, sawed, sawed or sawn'] },
  { item: 0, type: 'to be', first: 'be, was or were, been' },
  { item: 0, type: 'dreamt', first: 'dream, dreamed or dreamt, dreamed or dreamt' },
  { item: 0, min: 150, preview: true, check: ({ rows }) => new Set(rows.map((r) => r.title.split(',')[0])).size === rows.length },
  { item: 0, type: 'overtook', rows: 1, first: 'overtake, overtook, overtaken' },
  { item: 0, type: 'withstand', first: 'withstand, withstood, withstood' },
  { item: 0, type: 'mislaid', first: 'mislay, mislaid, mislaid' },
  { item: 0, type: 'relay', rows: 0 },
  { item: 0, type: 'return', rows: 0 },
  { item: 0, type: 'walked', rows: 0, shows: 'add -ed' },
]
