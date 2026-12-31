const WORDS =
  'anchor apricot autumn balcony beacon bicycle biscuit blanket blizzard bridge buffalo butterfly cabbage cactus camera candle canyon captain castle cathedral chocolate cinnamon circus compass coconut crystal diamond dolphin dragon eclipse elephant flamingo forest fountain galaxy garden giraffe guitar hammock helmet horizon island jigsaw journey jungle kangaroo kitchen koala lantern lemonade leopard library lighthouse lobster marathon monsoon mosquito mountain mushroom octopus orchard orchestra origami ostrich paddle panther parrot passport penguin pepper picnic platypus puzzle pyramid quartz raccoon rainbow raspberry rhythm rocket sandwich saxophone scissors shampoo skeleton snowflake squirrel strawberry submarine sunflower symphony telescope thunder tornado triangle trumpet umbrella unicorn vanilla violin volcano whisper whistle yogurt zeppelin'.split(' ')
const LIVES = 6

function game() {
  const word = WORDS[Math.floor(Math.random() * WORDS.length)].toUpperCase()
  const used = new Set()
  const view = () => {
    const wrong = [...used].filter((l) => !word.includes(l))
    const won = [...word].every((l) => used.has(l))
    const lost = wrong.length >= LIVES
    const mask = [...word].map((l) => (used.has(l) || lost ? l : '_')).join(' ')
    const section = `${mask}   ${won ? 'You got it' : lost ? 'Out of lives' : '♥'.repeat(LIVES - wrong.length) + '♡'.repeat(wrong.length)}`
    const again = { title: 'New Word', icon: 'refresh', run: (ctx) => (ctx.setQuery(''), ctx.render(game()), false) }
    return {
      title: 'Hangman',
      placeholder: wrong.length ? `Not in the word: ${wrong.join(' ')}` : 'Type a letter',
      columns: 7,
      empty: 'Not one of the choices. Clear the text to see them',
      actions: [again],
      grid:
        won || lost
          ? [{ ...again, section }]
          : [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].filter((l) => !used.has(l)).map((title) => ({
              section,
              title,
              run(ctx) {
                used.add(title)
                ctx.setQuery('')
                ctx.render(view())
                return false
              },
            })),
    }
  }
  return view()
}

export default {
  id: 'hangman',
  title: 'Hangman',
  about: 'Guess the hidden word letter by letter, with six lives.',
  icon: 'game',
  tags: ['Fun'],
  items: [{ title: 'Play Hangman', keywords: ['game', 'word', 'letters', 'spelling'], run: game }],
}

export const demo = 'hangman'

/** The first word: ANCHOR. */
const before = () => void (Math.random = () => 0)
export const tests = [
  { before, item: 0, rows: 26, shows: '_ _ _ _ _ _   ♥♥♥♥♥♥', then: [{ pick: 'O', rows: 25, shows: '_ _ _ _ O _   ♥♥♥♥♥♥', closed: false }, { pick: 'E', shows: ['♥♥♥♥♥♡'], check: ({ view }) => view.placeholder === 'Not in the word: E' }] },
  { before, item: 0, then: [...'ANCHO'].map((pick) => ({ pick })).concat({ pick: 'R', shows: 'A N C H O R   You got it', rows: 1 }, { pick: 'New Word', rows: 26 }) },
  { before, item: 0, then: [...'BDEFG'].map((pick) => ({ pick })).concat({ pick: 'I', shows: 'A N C H O R   Out of lives', rows: 1 }) },
  { before, item: 0, then: [{ pick: 'E' }, { type: 'e', rows: 0, shows: 'Not one of the choices' }] },
  { before, item: 0, action: 'New Word', rows: 26 },
  { before, item: 0, then: [...'EAN'].map((pick) => ({ pick })).concat({ pick: 'O', rows: 22, shows: 'A N _ _ O _   ♥♥♥♥♥♡', preview: true }) },
]
