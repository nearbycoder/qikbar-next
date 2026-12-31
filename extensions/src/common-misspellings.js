const WORDS =
  'absence accessible accidentally accommodate accordion achieve acquaintance acquire aggressive aisle amateur analysis apparent appearance argument asthma athlete attendance auxiliary bachelor balloon beautiful beginning benefited bizarre bouquet broccoli bureau business calendar camouflage cantaloupe Caribbean category ceiling cemetery chauffeur chief colleague commemorate commission commitment committee conceive connoisseur conscience conscientious conscious consensus controversy convenience courteous curiosity daiquiri definitely definition dependent descend diarrhea disappoint disastrous discipline dumbbell ecstasy eighth eligible embarrass entrepreneur environment exaggerate familiar fascinating February fiery fluorescent foreign foreseeable forty fulfill gauge generally genius government grammar grateful guarantee harass height hierarchy humorous hygiene hypocrisy ignorance immediately incidentally independent indispensable inoculate interesting irresistible itinerary jealous jewelry leisure liaison library license lieutenant loneliness maintenance maneuver medieval memento millennium miniature minuscule mischievous misspell mnemonic mortgage mysterious necessary neighbor niece ninth noticeable occasion occasionally occurred occurrence pamphlet parallel parliament particularly pastime perceive perseverance personnel pharaoh playwright pneumonia possession potatoes prairie precede preferred prerogative privilege probably professor pronunciation psychology publicly quarantine questionnaire queue receipt receive recommend referred relevant religious reminiscent renaissance repetition resistance restaurant rhyme rhythm ridiculous sacrifice sacrilegious schedule scissors secretary seize separate sergeant shepherd siege similar sophomore souvenir specifically supersede suppress surprise surveillance thorough threshold tomatoes truly twelfth tyranny ukulele unanimous unforeseen unnecessary until upholstery usually vacuum vegetable vicious Wednesday weird welcome withhold yacht'.split(' ')

/** Letters to add, drop, change or swap to get from one word to the other. */
function distance(a, b) {
  let before = []
  let last = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] !== b[j - 1]))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1)
    }
    before = last
    last = row
  }
  return last[b.length]
}

function list(query) {
  const q = query.trim().toLowerCase()
  return WORDS.map((title) => {
    const word = title.toLowerCase()
    // While typing, the start of a word is enough.
    const n = Math.min(distance(q, word), q[3] ? distance(q, word.slice(0, q.length)) + 1 : 9)
    return { title, n, icon: 'check', hint: n ? '' : 'spelled right', copy: title }
  })
    .filter((r) => !q || r.n <= Math.ceil(q.length / 4))
    .sort((a, b) => (q ? a.n - b.n : 0))
    .map(({ n, ...r }) => r)
}

export default {
  id: 'common-misspellings',
  title: 'Common Misspellings',
  about: 'Type a tricky word the way you think it goes, and copy the right spelling.',
  icon: 'check',
  tags: ['Language'],
  items: [
    {
      title: 'Common Misspellings',
      keywords: ['spelling', 'spell check', 'how do you spell', 'typo', 'correct'],
      run: () => ({ title: 'Spelling', placeholder: 'A word, right or wrong', empty: 'Nothing like that among the 209 words here', wait: 0, list }),
    },
  ],
}

export const demo = 'common misspellings'

const right = (wrong, title) => ({ item: 0, type: wrong, first: title })
export const tests = [
  { item: 0, type: 'definately', first: 'definitely', preview: true, then: { enter: true, copies: 'definitely' } },
  right('acomodate', 'accommodate'), right('Wierd', 'weird'), right('neccesary', 'necessary'), right('restaraunt', 'restaurant'), right('rythm', 'rhythm'), right('concensus', 'consensus'), right('goverment', 'government'), right('wensday', 'Wednesday'),
  { item: 0, type: 'separate', first: 'separate', shows: 'spelled right' },
  { item: 0, type: 'milleni', first: 'millennium' },
  { item: 0, type: 'spreadsheet', rows: 0, shows: 'Nothing like that' },
]
