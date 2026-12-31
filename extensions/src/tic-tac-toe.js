const LINES = ['012', '345', '678', '036', '147', '258', '048', '246']
const PLACES = ['Top left', 'Top', 'Top right', 'Left', 'Center', 'Right', 'Bottom left', 'Bottom', 'Bottom right']
const X = '❌'
const O = '⭕'
// The board is a list of nine: a mark, or the number of the free square.
const START = [1, 2, 3, 4, 5, 6, 7, 8, 9]
const wins = (board, who) => LINES.some((line) => [...line].every((i) => board[i] === who))
const free = (board) => board.filter((v) => v > 0)

/** How good the board is for `who`, who moves next: above 0 wins, 0 draws. Sooner counts more. */
function value(board, who) {
  const other = who === X ? O : X
  if (wins(board, other)) return -1
  const moves = free(board)
  return moves.length ? Math.max(...moves.map((n) => -0.9 * value(board.with(n - 1, who), other))) : 0
}

function reply(board, perfect) {
  const moves = free(board)
  if (!perfect && Math.random() < 0.3) return moves[Math.floor(Math.random() * moves.length)]
  const scores = moves.map((n) => -value(board.with(n - 1, O), X))
  return moves[scores.indexOf(Math.max(...scores))]
}

function view(board, perfect) {
  const end = wins(board, X) ? 'You win' : wins(board, O) ? 'The bar wins' : !free(board)[0] && 'A draw'
  const row = (i) => `\n| ${board.slice(i, i + 3).join(' | ')} |`
  const show = (ctx, next) => {
    ctx.setQuery('')
    ctx.render(view(next, perfect))
    return false
  }
  const again = { title: 'New Game', icon: 'refresh', run: (ctx) => show(ctx, START) }
  const detail = `# ${end || 'Your turn'}\n${row(0)}\n| :-: | :-: | :-: |${row(3)}${row(6)}`
  return {
    title: 'Tic-Tac-Toe',
    placeholder: 'Number of a square',
    empty: 'Not one of the choices. Clear the text to see them',
    split: true,
    list: end
      ? [{ ...again, detail }]
      : free(board).map((n) => ({
          title: `${n}`,
          subtitle: PLACES[n - 1],
          detail,
          run(ctx) {
            const next = board.with(n - 1, X)
            if (!wins(next, X) && free(next)[0]) next[reply(next, perfect) - 1] = O
            return show(ctx, next)
          },
        })),
    actions: [again],
  }
}

export default {
  id: 'tic-tac-toe',
  title: 'Tic-Tac-Toe',
  about: 'Three in a row against the bar, which slips now and then unless told not to.',
  icon: 'grid',
  tags: ['Fun'],
  prefs: [{ name: 'level', label: 'The bar plays', type: 'select', value: 'fair', options: [{ title: 'With some mistakes', value: 'fair' }, { title: 'Perfectly', value: 'perfect' }] }],
  items: [{ title: 'Play Tic-Tac-Toe', keywords: ['game', 'noughts', 'crosses', 'xo'], run: ({ prefs }) => view(START, prefs.level === 'perfect') }],
}

export const demo = 'tic-tac-toe'

const perfect = { level: 'perfect' }
const board = (a, b, c) => `| ${a} |\n| :-: | :-: | :-: |\n| ${b} |\n| ${c} |`
export const tests = [
  // The center is the only answer to a corner that doesn't lose.
  { prefs: perfect, item: 0, rows: 9, first: '1', shows: ['# Your turn', 'Top left'], then: { pick: 0, closed: false, rows: 7, shows: board('❌ | 2 | 3', '4 | ⭕ | 6', '7 | 8 | 9') } },
  // Two in a row are blocked, and three are made when possible.
  { prefs: perfect, item: 0, then: [{ pick: '1' }, { pick: '2', shows: board('❌ | ❌ | ⭕', '4 | ⭕ | 6', '7 | 8 | 9'), preview: true }, { pick: '9', rows: 1, shows: ['# The bar wins', board('❌ | ❌ | ⭕', '4 | ⭕ | 6', '⭕ | 8 | ❌')] }, { pick: 0, rows: 9, shows: '# Your turn' }] },
  { prefs: perfect, item: 0, then: [{ pick: '1' }, { pick: '9' }, { pick: '8' }, { pick: '3' }, { pick: '4', shows: '# A draw' }] },
  // A bar that always takes the first free square loses.
  { before: () => void (Math.random = () => 0), item: 0, then: [{ pick: '5' }, { pick: '3' }, { pick: '7', shows: '# You win' }, { action: 'New Game', rows: 9 }] },
]
