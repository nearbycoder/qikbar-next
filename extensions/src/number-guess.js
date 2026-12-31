function play(ctx) {
  const secret = 1 + Math.floor(Math.random() * 100)
  let low = 1
  let high = 100
  let count = 0
  const view = (title) => ({
    title,
    placeholder: `Guess ${count + 1}: a number from ${low} to ${high}`,
    empty: 'Type a number and press Enter',
    wait: 0,
    list(query) {
      const guess = Number(query)
      if (!query.trim()) return []
      if (!(Number.isInteger(guess) && guess >= 1 && guess <= 100)) throw new Error('Type a whole number from 1 to 100')
      return [
        {
          id: 'guess',
          title: `Guess ${guess}`,
          subtitle: guess < low || guess > high ? `You already know it is from ${low} to ${high}` : undefined,
          icon: 'target',
          run(c) {
            count++
            if (guess === secret) {
              const best = Math.min(count, ctx.store.get('best') ?? count)
              ctx.store.set('best', best)
              return { toast: `${secret} is right. Guesses: ${count}, your best: ${best}` }
            }
            if (guess < secret) low = Math.max(low, guess + 1)
            else high = Math.min(high, guess - 1)
            c.setQuery('')
            c.render(view(`${guess} is too ${guess < secret ? 'low' : 'high'}`))
            return false
          },
        },
      ]
    },
  })
  return view('Guess the Number')
}

export default {
  id: 'number-guess',
  title: 'Guess the Number',
  about: 'Find a secret number from 1 to 100 in as few guesses as you can.',
  icon: 'target',
  tags: ['Fun'],
  items: [{ title: 'Play Guess the Number', keywords: ['game', 'higher', 'lower', 'secret'], run: play }],
}

export const demo = 'guess the number'

/** The secret number is 42. */
const before = () => void (Math.random = () => 0.41)
export const tests = [
  {
    before, item: 0, rows: 0, shows: 'Type a number',
    then: [
      { type: '50', first: 'Guess 50' },
      { enter: true, rows: 0, shows: '50 is too high', closed: false, check: ({ view }) => view.placeholder === 'Guess 2: a number from 1 to 49' },
      { type: '41', pick: 0, shows: '41 is too low' },
      { type: '12', shows: 'already know it is from 42 to 49' },
      { type: '42', enter: true, preview: true, shows: '42 is right. Guesses: 3, your best: 3', stores: { best: 3 }, closed: true },
    ],
  },
  { before, store: { best: 1 }, item: 0, type: '42', enter: true, shows: 'Guesses: 1, your best: 1' },
  { item: 0, type: '101', fails: 'from 1 to 100' },
  { item: 0, type: 'ten', fails: 'Type a whole number' },
]
