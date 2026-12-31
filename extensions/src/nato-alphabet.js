const WORDS = 'Alfa Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliett Kilo Lima Mike November Oscar Papa Quebec Romeo Sierra Tango Uniform Victor Whiskey X-ray Yankee Zulu'.split(' ')
const DIGITS = 'Zero One Two Three Four Five Six Seven Eight Nine'.split(' ')
const MARKS = { '-': 'Dash', '.': 'Dot', '/': 'Slash', '@': 'At', _: 'Underscore', '#': 'Number sign', '+': 'Plus' }

const word = (c) => (/[a-z]/i.test(c) ? WORDS[c.toLowerCase().charCodeAt(0) - 97] : (DIGITS[c === ' ' ? NaN : c] ?? MARKS[c] ?? c))
const row = (c, i) => ({ id: `${i}`, title: word(c), icon: c.toUpperCase(), hint: c.toUpperCase(), copy: word(c) })

function list(query) {
  // é is spelled as e.
  const text = query.trim().normalize('NFD').replace(/\p{M}/gu, '')
  if (!text) return [...'abcdefghijklmnopqrstuvwxyz0123456789'].map(row)
  const spelled = text.split(/\s+/).map((w) => [...w].map(word).join(' ')).join(', ')
  return [{ id: 'all', title: spelled.slice(0, 300), icon: 'mic', copy: spelled }, ...[...text].filter((c) => c !== ' ').slice(0, 60).map(row)]
}

export default {
  id: 'nato-alphabet',
  title: 'NATO Alphabet',
  about: 'Spell a name or code over the phone: Alfa, Bravo, Charlie.',
  icon: 'mic',
  tags: ['Language'],
  items: [
    {
      title: 'NATO Alphabet',
      keywords: ['spell', 'phonetic', 'radio', 'alpha bravo', 'military', 'letters'],
      run: () => ({ title: 'NATO Alphabet', placeholder: 'Type a name or code to spell', empty: 'Type letters or digits', wait: 0, list }),
    },
  ],
}

export const demo = 'nato alphabet'
export const tests = [
  { item: 0, rows: 36, first: 'Alfa' },
  { item: 0, type: 'Zoë 9', rows: 5, first: 'Zulu Oscar Echo, Nine', then: { enter: true, copies: 'Zulu Oscar Echo, Nine' } },
  { item: 0, type: 'a.b@c', first: 'Alfa Dot Bravo At Charlie' },
  { item: 0, type: 'x-7j', first: 'X-ray Dash Seven Juliett', then: { pick: 'Juliett', copies: 'Juliett' } },
  { item: 0, type: 'QR7K2X', rows: 7, first: 'Quebec Romeo Seven Kilo Two X-ray', preview: true },
]
