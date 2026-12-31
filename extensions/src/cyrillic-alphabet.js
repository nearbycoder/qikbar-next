// Letter, Latin letters, how it sounds. A dot marks the ones only Ukrainian has.
const LETTERS =
  'а a a in father|б b b in bed|в v v in van|г g g in go; h in Ukrainian|ґ g g in go, Ukrainian|д d d in dog|е e ye in yes; e in Ukrainian|ё yo yo in yonder|є ye ye in yes, Ukrainian|ж zh s in pleasure|з z z in zoo|и i ee in see; in Ukrainian i in bit|і i ee in see, Ukrainian|ї yi yee in yeast, Ukrainian|й y y in boy|к k k in sky|л l l in full|м m m in man|н n n in no|о o o in more|п p p in spin|р r rolled r|с s s in see|т t t in stop|у u oo in boot|ф f f in fan|х kh ch in Scottish loch|ц ts ts in cats|ч ch ch in chat|ш sh sh in ship|щ shch long soft sh; shch in Ukrainian|ъ – no sound, keeps the letters around it apart|ы y i in bill, further back|ь – no sound, softens the letter before it|э e e in met|ю yu u in use|я ya ya in yard'
    .split('|')
    .map((l) => l.match(/(\S) (\S+) (.+)/).slice(1))

const TO_LATIN = Object.fromEntries(LETTERS.map(([c, latin]) => [c, latin === '–' ? '' : latin]))
// Longest first: shch before sh before s.
const TO_CYRILLIC = LETTERS.filter(([c]) => !/[ґєіїъьэ]/.test(c)).map(([c, latin]) => [latin, c]).concat([['yi', 'ый'], ['j', 'й'], ['h', 'х'], ['c', 'ц'], ['w', 'в'], ['x', 'кс'], ['q', 'к'], ["'", 'ь']]).sort((a, b) => b[0].length - a[0].length)

const capital = (from, to) => (from === from.toLowerCase() ? to : to.charAt(0).toUpperCase() + to.slice(1))
// Ukraine’s official system: г is h, и is y, and є, ї, й, ю, я start with y only at the start of a word.
const UKRAINIAN = { г: 'h', и: 'y', є: 'ie', ї: 'i', й: 'i', ю: 'iu', я: 'ia' }
const latin = (text, own) =>
  text
    .replace(/(?<=\p{L})['’ʼ](?=\p{L})/gu, (c) => (own ? '' : c))
    .replace(/зг|./gisu, (c, at, all) => {
      const small = c.toLowerCase()
      const inside = /[ги]/.test(small) || /\p{L}/u.test(all[at - 1] ?? '')
      return capital(c[0], (own && (c[1] ? 'zgh' : inside && UKRAINIAN[small])) || [...small].map((x) => TO_LATIN[x] ?? x).join(''))
    })

function cyrillic(text) {
  let out = ''
  for (let i = 0; i < text.length; ) {
    const [from, to] = TO_CYRILLIC.find(([l]) => text.slice(i, i + l.length).toLowerCase() === l) ?? [text[i], text[i]]
    // At the end of a word or after a vowel, y is й.
    out += capital(text[i], from === 'y' && /[аеиоуыэюя]$/i.test(out) ? 'й' : to)
    i += from.length
  }
  return out
}

function list(query) {
  const text = query.trim()
  const rows = LETTERS.map(([c, l, sound]) => ({ title: `${c.toUpperCase()} ${c}`, subtitle: sound, hint: l, icon: 'text', copy: c }))
  if (!text) return rows
  // Зеленський could be either language, and is Zelenskiy in one and Zelenskyi in the other.
  const all = !/[Ѐ-ӿ]/.test(text)
    ? [['In Cyrillic, by sound', cyrillic(text)]]
    : [/[ґєії]/i.test(text) ? 0 : ['In Latin letters', latin(text)], /[ыэёъ]/i.test(text) ? 0 : ['In Latin letters, from Ukrainian', latin(text, true)]].filter(Boolean)
  return [
    ...all.filter(([, title], i) => title !== text && title !== all[i - 1]?.[1]).map(([hint, title]) => ({ id: hint, title: title.slice(0, 300), hint, icon: 'language', copy: title })),
    ...rows.filter((r) => r.hint === text.toLowerCase() || r.copy === text.toLowerCase()),
  ]
}

export default {
  id: 'cyrillic-alphabet',
  title: 'Cyrillic Alphabet',
  about: 'Read and write Russian and Ukrainian letters: type text to change its alphabet.',
  icon: 'language',
  tags: ['Language'],
  items: [
    {
      title: 'Cyrillic Alphabet',
      keywords: ['russian', 'ukrainian', 'transliterate', 'letters', 'romanize'],
      run: () => ({ title: 'Cyrillic', placeholder: 'Type in Cyrillic or Latin letters', empty: 'Type some letters', wait: 0, list }),
    },
  ],
}

export const demo = 'cyrillic alphabet'
export const tests = [
  { item: 0, rows: 37, first: 'А а', shows: ['Щ щ', 's in pleasure'] },
  { item: 0, type: 'Спасибо, Юрий', first: 'Spasibo, Yuriy', then: { enter: true, copies: 'Spasibo, Yuriy' } },
  { item: 0, type: 'Київ', first: 'Kyiv' },
  { item: 0, type: 'Зеленський', rows: 2, first: 'Zelenskiy', shows: ['Zelenskyi', 'from Ukrainian'] },
  { item: 0, type: 'Объём Крым', rows: 1, first: 'Obyom Krym' },
  { item: 0, type: 'Володимир і Юлія Григорій', first: 'Volodymyr i Yuliia Hryhorii' },
  { item: 0, type: 'Їжакевич Згорани Стефанія п’ять', first: 'Yizhakevych Zghorany Stefaniia piat' },
  { item: 0, type: 'Борщ', first: 'Borshch' },
  { item: 0, type: 'Privet', first: 'Привет' },
  { item: 0, type: 'Moskva borshch tolstoy', first: 'Москва борщ толстой' },
  { item: 0, type: 'zh', rows: 2, first: 'ж', shows: 's in pleasure' },
  { item: 0, type: '123', rows: 0, shows: 'Type some letters' },
]
