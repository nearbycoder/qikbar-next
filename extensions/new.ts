/** bun extensions/new.ts <id> ["Title"] [Category]   write a small extension that already passes its tests */

import { existsSync, writeFileSync } from 'node:fs'
import { CATEGORIES, SRC } from './meta.ts'

const [id = '', title = id.split('-').map((w) => w[0]?.toUpperCase() + w.slice(1)).join(' '), category = 'Text'] = process.argv.slice(2)
const stop = (message: string): never => (console.error(message), process.exit(1))
const file = `${SRC}${id}.js`
if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(id)) stop('Usage: bun extensions/new.ts <id> ["Title"] [Category]\nThe id is lowercase words joined by dashes, such as text-case.')
if (!CATEGORIES.includes(category)) stop(`Unknown category. Pick one of ${CATEGORIES.join(', ')}.`)
if (existsSync(file)) stop(`${file} exists already`)

const name = JSON.stringify(title).slice(1, -1).replaceAll("'", "\\'").replaceAll('\\"', '"')
writeFileSync(
  file,
  `export default {
  id: '${id}',
  title: '${name}',
  about: 'Copy text reversed.',
  icon: 'text',
  tags: ['${category}'],
  items: [
    {
      title: '${name}',
      keywords: [],
      args: [{ name: 'text', placeholder: 'Text' }],
      run: ({ args }) => ({ copy: [...args.text].reverse().join('') }),
    },
  ],
}

export const demo = '${id.replaceAll('-', ' ')}'
export const tests = [{ item: 0, args: { text: 'abc' }, copies: 'cba' }]
`,
)
console.log(`Wrote extensions/src/${id}.js\nNext: change it, then run bun extensions/test.ts ${id}`)
