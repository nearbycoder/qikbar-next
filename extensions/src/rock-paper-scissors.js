// Each hand beats the one before it, and scissors come before rock.
const HANDS = [['Rock', '🪨', 'blunts'], ['Paper', '📄', 'wraps'], ['Scissors', '✂️', 'cut']]

function game(store, section = 'Choose your hand') {
  const [you, bar, draws] = store.get('score') ?? [0, 0, 0]
  return {
    title: 'Rock Paper Scissors',
    placeholder: `You ${you}, bar ${bar}, draws ${draws}`,
    list: HANDS.map(([title, icon], mine) => ({
      id: title,
      section,
      title,
      icon,
      run(ctx) {
        const theirs = Math.floor(Math.random() * 3)
        const result = (mine - theirs + 3) % 3
        const beats = (a, b) => `${HANDS[a][0]} ${HANDS[a][2]} ${HANDS[b][0].toLowerCase()}`
        const score = [you, bar, draws]
        score[[2, 0, 1][result]]++
        store.set('score', score)
        ctx.setQuery('')
        ctx.render(game(store, [`Draw: ${title} against ${title.toLowerCase()}`, `You win: ${beats(mine, theirs)}`, `You lose: ${beats(theirs, mine)}`][result]))
        return false
      },
    })),
    actions: [{ title: 'Reset Score', icon: 'refresh', run: (ctx) => (store.set('score'), ctx.render(game(store)), false) }],
  }
}

export default {
  id: 'rock-paper-scissors',
  title: 'Rock Paper Scissors',
  about: 'Play against the bar. The score is kept between visits.',
  icon: '✂️',
  tags: ['Fun'],
  items: [{ title: 'Play Rock Paper Scissors', keywords: ['game', 'hand', 'roshambo'], run: ({ store }) => game(store) }],
}

export const demo = 'rock paper scissors'

/** Fixes the bar's hand: 0 rock, 1 paper, 2 scissors. */
const hand = (n) => () => void (Math.random = () => n / 3 + 0.1)
export const tests = [
  { before: hand(2), item: 0, rows: 3, pick: 'Rock', shows: 'You win: Rock blunts scissors', stores: { score: [1, 0, 0] }, closed: false },
  { before: hand(2), store: { score: [4, 1, 0] }, item: 0, type: 'pap', pick: 0, shows: 'You lose: Scissors cut paper', rows: 3, stores: { score: [4, 2, 0] } },
  { before: hand(0), item: 0, pick: 'Paper', shows: 'You win: Paper wraps rock' },
  { before: hand(0), item: 0, pick: 'Scissors', shows: 'You lose: Rock blunts scissors' },
  { before: hand(1), item: 0, pick: 'Paper', shows: 'Draw: Paper against paper', stores: { score: [0, 0, 1] }, then: { action: 'Reset', shows: 'Choose your hand', check: ({ store }) => !store.score } },
]
