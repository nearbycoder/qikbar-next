/** The first numbers: F(0) = 0, F(1) = 1, and so on up to F(n). */
function series(n) {
  const out = [0n, 1n]
  while (out.length <= n) out.push(out.at(-1) + out.at(-2))
  return out.slice(0, n + 1)
}
const cut = (text) => (text.length > 120 ? `${text.slice(0, 50)}…${text.slice(-20)}` : text)

function rows(query) {
  const text = query.replace(/[,\s]/g, '')
  if (!/^\d{1,30}$/.test(text)) return []
  const out = []
  if (text <= 10000) {
    const all = series(+text)
    const value = `${all.at(-1)}`
    out.push(
      { id: 'value', title: cut(value), subtitle: value.length > 120 ? `${value.length} digits` : undefined, hint: `F(${+text})`, copy: value },
      { id: 'series', title: cut(all.join(', ')), hint: `F(0) to F(${+text})`, copy: all.join(', ') },
    )
  }
  // F(150) has 31 digits.
  const at = series(150).lastIndexOf(BigInt(text))
  out.push({ id: 'member', title: `${text} is ${at < 0 ? 'not a Fibonacci number' : `the Fibonacci number F(${at})`}`, icon: at < 0 ? 'x' : 'check', copy: text })
  return out
}

export default {
  id: 'fibonacci',
  title: 'Fibonacci Numbers',
  about: 'Get the nth Fibonacci number, the whole series, or check a number.',
  icon: '🐚',
  tags: ['Math'],
  items: [
    {
      title: 'Fibonacci Numbers',
      keywords: ['sequence', 'series', 'nth', 'golden'],
      run: () => ({ title: 'Fibonacci', placeholder: 'Position, or a number to check', empty: 'Type a position up to 10000, or a number of up to 30 digits to check', wait: 0, list: rows }),
    },
  ],
  sources: [{ match: /^fib(onacci)? ?\(?\d{1,5}\)?$/i, top: true, search: (query) => rows(query.replace(/\D/g, '')).slice(0, 2) }],
}

export const demo = 'fibonacci 20'
export const tests = [
  { query: 'fibonacci 20', rows: 2, first: '6765', shows: ['F(20)', '0, 1, 1, 2, 3, 5, 8'], then: { pick: 0, copies: '6765' } },
  { query: 'fib(10)', pick: 1, copies: '0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55' },
  { item: 0, rows: 0, shows: 'Type a position' },
  { item: 0, type: '0', first: '0', shows: '0 is the Fibonacci number F(0)' },
  { item: 0, type: '144', shows: '144 is the Fibonacci number F(12)' },
  { item: 0, type: '100', first: '354224848179261915075', shows: '100 is not a Fibonacci number' },
  { item: 0, type: '1000', shows: '209 digits', then: { pick: 0, copies: /^43466557686937456435688527675040625802564660517371780402481729089536555417949051890403879840079255169295922593080322634775209689623239873322471161642996440906533187938298969649928516003704476137795166849228875$/ } },
  { item: 0, type: '12345678901', rows: 1, shows: 'not a Fibonacci' },
  { item: 0, type: 'ten', rows: 0 },
  { query: 'fib about it', rows: 0 },
]
