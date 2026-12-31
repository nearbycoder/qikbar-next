// Each row of the table starts with its consonant; the vowels follow as a, i, u, e, o. A space is a gap.
const TABLE = 'あいうえお|kかきくけこ|sさしすせそ|tたちつてと|nなにぬねの|hはひふへほ|mまみむめも|yや ゆ よ|rらりるれろ|wわ   を|gがぎぐげご|zざじずぜぞ|dだぢづでど|bばびぶべぼ|pぱぴぷぺぽ'
const ODD = { si: 'shi', ti: 'chi', tu: 'tsu', hu: 'fu', zi: 'ji', di: 'ji', du: 'zu' }

/** Pairs of kana and Latin letters. */
const KANA = TABLE.split('|').flatMap((row) => {
  const c = /[a-z]/.test(row[0]) ? row[0] : ''
  return [...row.slice(c.length)].map((kana, i) => [kana, ODD[c + 'aiueo'[i]] ?? c + 'aiueo'[i]]).filter(([kana]) => kana !== ' ')
})
KANA.push(['ん', 'n'])
/** きゃ is kya, しゃ is sha. */
const PAIRS = [...'きしちにひみりぎじびぴ'].flatMap((kana) => {
  const c = KANA.find((k) => k[0] === kana)[1].slice(0, -1)
  return [...'ゃゅょ'].map((small, i) => [kana + small, c + (/(sh|ch|j)$/.test(c) ? '' : 'y') + 'auo'[i]])
})
/** For words from abroad: ふぁ is fa, as in ソファ. */
const FOREIGN = [...'ふぁfaふぃfiふぇfeふぉfoてぃtiでぃdiうぃwiうぇweうぉwoしぇsheちぇcheじぇjeゔぁvaゔぃviゔぇveゔぉvoゔvu'.matchAll(/([^a-z]+)([a-z]+)/g)].map((m) => m.slice(1))
const ALL = [...PAIRS, ...FOREIGN, ...KANA]
// What you type on a keyboard also works: si, tya, wo.
const TYPED = [...KANA, ...PAIRS, ...FOREIGN, ['ぢ', 'di'], ['づ', 'du'], ...KANA.flatMap(([kana, latin]) => Object.entries(ODD).filter(([k, v]) => v === latin && k[0] !== 'd').map(([k]) => [kana, k])), ['ー', '-'], ['、', ','], ['。', '.']].sort((a, b) => b[1].length - a[1].length)

const katakana = (text) => text.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 96))
const hiragana = (text) => text.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96))

function kana(text) {
  let out = ''
  // こんにちは is written with ha and said with wa.
  for (let rest = text.toLowerCase().replace(/\b(konnichi|konban)wa\b/g, '$1ha'); rest; ) {
    // A double consonant is a small tsu; nn before a vowel is n + na.
    if (/^([^aiueon\W])\1|^tch/.test(rest)) (out += 'っ'), (rest = rest.slice(1))
    else if (/^n'/.test(rest)) (out += 'ん'), (rest = rest.slice(2))
    else {
      const [to, from] = TYPED.find(([, latin]) => rest.startsWith(latin)) ?? [rest[0], rest[0]]
      out += to
      rest = rest.slice(from.length)
    }
  }
  return out
}

const latin = (text) =>
  hiragana(text)
    .replace(/ん(?=[あいうえおやゆよ])/g, "n'")
    .replace(/.[ゃゅょぁぃぅぇぉ]|[ぁ-ゖ]/g, (k) => ALL.find((a) => a[0] === k)?.[1] ?? [...k].map((x) => ALL.find((a) => a[0] === x)?.[1] ?? x).join(''))
    .replace(/っ([a-z])?/g, (_, c = '') => (c === 'c' ? 't' : c) + c)
    .replace(/([aiueo])ー/g, '$1$1')

const row = (hint, title) => ({ id: hint, title: title.slice(0, 300), hint, icon: 'language', copy: title })

function list(query) {
  const text = query.trim()
  if (!text) return KANA.map(([k, l]) => ({ id: k, title: `${k}  ${katakana(k)}`, hint: l, icon: 'text', copy: k }))
  if (/[ぁ-ヶ]/.test(text)) return [row('Latin letters', latin(text)), row('Hiragana', hiragana(text)), row('Katakana', katakana(text))]
  const h = kana(text)
  return h === text.toLowerCase() ? [] : [row('Hiragana', h), row('Katakana', katakana(h))]
}

export default {
  id: 'hiragana-katakana',
  title: 'Hiragana and Katakana',
  about: 'Turn Latin letters into Japanese kana and back, or look up the characters.',
  icon: 'language',
  tags: ['Language'],
  items: [
    {
      title: 'Hiragana and Katakana',
      keywords: ['japanese', 'kana', 'romaji', 'alphabet', 'transliterate'],
      run: () => ({ title: 'Kana', placeholder: 'Type “konnichiwa” or kana', empty: 'Type Japanese in Latin letters or kana', wait: 0, list }),
    },
  ],
}

export const demo = 'hiragana and katakana'
export const tests = [
  { item: 0, rows: 71, first: 'あ  ア', shows: ['ん  ン', 'tsu', 'を  ヲ'] },
  { item: 0, type: 'sushi', rows: 2, first: 'すし', shows: 'スシ', then: { enter: true, copies: 'すし' } },
  { item: 0, type: 'konnichiha', first: 'こんにちは' },
  { item: 0, type: 'konnichiwa', first: 'こんにちは' },
  { item: 0, type: 'ソファ パーティー', first: 'sofa paatii' },
  { item: 0, type: 'チェック シェフ ヴァイオリン', first: 'chekku shefu vaiorin' },
  { item: 0, type: 'fairu', shows: 'ファイル' },
  { item: 0, type: 'chekku', shows: 'チェック' },
  { item: 0, type: 'しんよう', first: "shin'you" },
  { item: 0, type: 'あっ', first: 'a' },
  { item: 0, type: 'gakkou', first: 'がっこう' },
  { item: 0, type: 'matcha', first: 'まっちゃ' },
  { item: 0, type: 'okaasan onna', first: 'おかあさん おんな' },
  { item: 0, type: "shin'you", first: 'しんよう' },
  { item: 0, type: 'Toukyou', first: 'とうきょう', shows: 'トウキョウ' },
  { item: 0, type: 'ra-men', shows: 'ラーメン' },
  { item: 0, type: 'コーヒー', rows: 3, first: 'koohii', shows: 'こーひー' },
  { item: 0, type: 'まっちゃ', first: 'matcha' },
  { item: 0, type: 'きょうと', first: 'kyouto' },
  { item: 0, type: '123', rows: 0, shows: 'Type Japanese' },
]
