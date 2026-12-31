const roll = (sides) => 1 + Math.floor((crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32) * sides)

/** Roll dice notation: `2d6+3`, `d20`, `4d6kh3` keeps the highest three, `2d20kl1` the lowest one. */
function dice(text) {
  let total = 0
  const parts = []
  for (const [, sign, count, sides, keep, kept, plus] of text.matchAll(/([+-]?)(?:(\d*)d(\d+|%)(?:(k[hl]?|d[hl])(\d+))?|(\d+))/gi)) {
    let sum = +plus
    let shown = plus
    if (sides) {
      const n = +(count || 1)
      const max = sides === '%' ? 100 : +sides
      if (!(n >= 1 && n <= 100 && max >= 2 && max <= 1000)) throw new Error('Roll 1 to 100 dice with 2 to 1000 sides')
      const all = Array.from({ length: n }, () => roll(max))
      const order = all.map((_, i) => i).sort((a, b) => all[b] - all[a])
      const k = Math.min(kept ?? n, n)
      // Highest first, so keeping the lowest or dropping the highest takes the end.
      const use = new Set(!keep ? order : /^kl/i.test(keep) ? order.slice(n - k) : /^dh/i.test(keep) ? order.slice(k) : /^dl/i.test(keep) ? order.slice(0, n - k) : order.slice(0, k))
      sum = all.reduce((s, v, i) => s + (use.has(i) ? v : 0), 0)
      shown = all.map((v, i) => (use.has(i) ? v : `(${v})`)).join(', ')
    }
    total += sign === '-' ? -sum : sum
    parts.push((parts.length || sign === '-' ? (sign || '+') + ' ' : '') + shown)
  }
  return { title: String(total), subtitle: parts.join(' ') }
}

const DICE = /^(\d*d(\d+|%)((k[hl]?|d[hl])\d+)?|\d+)([+-](\d*d(\d+|%)((k[hl]?|d[hl])\d+)?|\d+))*$/i

function view(text, past = []) {
  const all = [dice(text), ...past].slice(0, 50)
  return {
    title: `Roll ${text}`,
    list: all.map((r, i) => ({
      ...r,
      id: `${i}`,
      icon: 'dice',
      hint: i ? `Roll ${all.length - i}` : 'Roll again',
      run: (ctx) => (ctx.render(view(text, all)), false),
      actions: [{ title: 'Copy Result', icon: 'copy', run: () => ({ copy: `${text} = ${r.title}` }) }],
    })),
  }
}

export default {
  id: 'dice-roller',
  title: 'Dice Roller',
  about: 'Roll any dice, such as d20, 2d6+3 or 4d6kh3.',
  icon: 'dice',
  tags: ['Fun'],
  items: [
    {
      title: 'Roll Dice',
      keywords: ['die', 'd6', 'd20', 'throw', 'dnd', 'rpg', 'advantage', 'yahtzee'],
      args: [{ name: 'dice', placeholder: '2d6+3 (2d6)', optional: true }],
      run({ args }) {
        const text = args.dice.replace(/\s/g, '').toLowerCase() || '2d6'
        if (!/d/.test(text) || !DICE.test(text)) throw new Error('Write dice as 2d6+3: how many, d, and the number of sides')
        return view(text)
      },
    },
  ],
  sources: [
    {
      title: 'Dice Roller',
      match: /^(roll \d*|\d+|(?=d(4|6|8|10|12|20|100|%)(\D|$)))d(\d+|%)((k[hl]?|d[hl])\d+)?( ?[+-] ?(\d*d(\d+|%)|\d+))*$/i,
      top: true,
      search(query) {
        const text = query.replace(/^roll|\s/gi, '').toLowerCase()
        const r = dice(text)
        return [{ id: 'dice', ...r, title: `${text} = ${r.title}`, icon: 'dice', hint: 'Roll again', run: () => view(text) }]
      },
    },
  ],
}

export const demo = '2d6+3'
const sum = (text) => text.match(/\d+/g).reduce((s, n) => s + +n, 0)
export const tests = [
  { query: '2d6+3', rows: 1, first: /^2d6\+3 = \d+$/, check: ({ rows: [r] }) => +r.title.split(' = ')[1] === sum(r.subtitle) && / \+ 3$/.test(r.subtitle) },
  { query: 'roll d20', first: /^d20 = \d+$/, then: [{ pick: 0, rows: 1, shows: 'Roll d20' }, { pick: 0, rows: 2 }, { action: 'Copy Result', copies: /^d20 = \d+$/ }] },
  { query: '4d6kh3', check: ({ rows: [r] }) => +r.title.split(' = ')[1] === sum(r.subtitle.replace(/\(\d\)/, '')) && +r.subtitle.match(/\((\d)\)/)[1] === Math.min(...r.subtitle.match(/\d/g)) },
  { query: '2d20kl1', check: ({ rows: [r] }) => +r.title.split(' = ')[1] === Math.min(...r.subtitle.match(/\d+/g)) },
  { query: '3d6dl1', check: ({ rows: [r] }) => +r.subtitle.match(/\((\d)\)/)[1] === Math.min(...r.subtitle.match(/\d/g)) },
  { query: '3d6dh1', check: ({ rows: [r] }) => +r.subtitle.match(/\((\d)\)/)[1] === Math.max(...r.subtitle.match(/\d/g)) },
  { item: 0, args: { dice: '100d2 - 1D4' }, check: ({ rows: [r] }) => +r.title >= 96 && +r.title <= 199 && / - \d$/.test(r.subtitle) },
  { item: 0, rows: 1, shows: 'Roll 2d6' },
  { item: 0, args: { dice: 'three' }, fails: 'Write dice as 2d6+3' },
  { item: 0, args: { dice: '2d1' }, fails: '2 to 1000 sides' },
  { query: 'd3', rows: 0 },
  { query: '2024', rows: 0 },
]
