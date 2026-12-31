const flip = () => crypto.getRandomValues(new Uint8Array(1))[0] & 1

export default {
  id: 'coin-flip',
  title: 'Coin Flip',
  about: 'Flip a fair coin once, or up to 10,000 times.',
  icon: '🪙',
  tags: ['Fun'],
  items: [
    { title: 'Flip a Coin', keywords: ['heads or tails', 'toss', 'decide', 'random', 'yes or no'], run: () => ({ toast: flip() ? 'Heads' : 'Tails' }) },
    {
      title: 'Flip Many Coins',
      keywords: ['heads or tails', 'toss', 'streak', 'probability'],
      quiet: true,
      args: [{ name: 'count', placeholder: 'How many (up to 10,000)', type: 'number' }],
      run({ args }) {
        const n = Math.floor(args.count)
        if (!(n >= 1 && n <= 10000)) throw new Error('Enter a number from 1 to 10,000')
        const flips = Array.from({ length: n }, () => (flip() ? 'H' : 'T')).join('')
        const heads = flips.replaceAll('T', '').length
        const row = (hint, title, copy = title) => ({ id: hint, title, hint, icon: '🪙', copy })
        const share = (k) => `${k} (${((100 * k) / n).toFixed(1)}%)`
        return {
          title: `${n} Coin${n > 1 ? 's' : ''}`,
          list: [
            row('Heads', share(heads)),
            row('Tails', share(n - heads)),
            row('Longest streak', String(Math.max(...flips.match(/H+|T+/g).map((s) => s.length)))),
            row('In order', flips.length > 60 ? flips.slice(0, 60) + '…' : flips, flips),
          ],
        }
      },
    },
  ],
}

export const demo = 'flip a coin'
export const tests = [
  { item: 'Flip a Coin', closed: true, shows: /^(Heads|Tails)$/m },
  { item: 'Many', args: { count: 200 }, rows: 4, shows: '200 Coins', check: ({ rows }) => parseInt(rows[0].title) + parseInt(rows[1].title) === 200, preview: true, then: { pick: 3, copies: /^[HT]{200}$/ } },
  { item: 'Many', args: { count: 1 }, shows: ['1 Coin', '1 (100.0%)', '0 (0.0%)'], hides: 'Coins' },
  { item: 'Many', args: { count: 10001 }, fails: 'from 1 to 10,000' },
]
