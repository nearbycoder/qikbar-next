const LICENSES = {
  mit: ['MIT', 'Do anything, keep the notice. The usual choice for libraries.'],
  'apache-2.0': ['Apache 2.0', 'Like MIT, and grants the right to use patents.'],
  'gpl-3.0': ['GNU GPL 3', 'Whoever passes it on, changed or not, must share the source.'],
  'agpl-3.0': ['GNU AGPL 3', 'Like GPL, also for software that people use over a network.'],
  'lgpl-3.0': ['GNU LGPL 3', 'Changes to the library stay open, programs that use it need not.'],
  'mpl-2.0': ['Mozilla 2.0', 'Changed files stay open, the rest of a program need not.'],
  'bsd-2-clause': ['BSD 2-Clause', 'Like MIT, in other words.'],
  'bsd-3-clause': ['BSD 3-Clause', 'Like MIT, but your name may not be used for advertising.'],
  isc: ['ISC', 'Like MIT, shorter.'],
  '0bsd': ['BSD Zero Clause', 'Do anything, no notice needed.'],
  unlicense: ['The Unlicense', 'Gives the work to the public domain.'],
  'cc0-1.0': ['CC0 1.0', 'Gives up all rights. Usual for data and pictures; grants no patents.'],
}

export default {
  id: 'license-picker',
  title: 'License Picker',
  about: 'Copy the full text of an open source license with your name and the year.',
  icon: 'file',
  tags: ['Developer'],
  prefs: [{ name: 'holder', label: 'Copyright holder', placeholder: 'Your name or company' }],
  items: [
    {
      title: 'Pick a License',
      keywords: ['open source', 'mit', 'apache', 'gpl', 'bsd', 'copyright', 'legal'],
      run: ({ prefs }) => ({
        title: 'Licenses',
        placeholder: 'Find a license',
        list: Object.entries(LICENSES).map(([key, [title, subtitle]]) => ({
          title,
          subtitle,
          keywords: [key],
          icon: 'file',
          async run() {
            const res = await fetch(`https://api.github.com/licenses/${key}`)
            if (res.status === 403 || res.status === 429) throw new Error('GitHub allows 60 requests an hour, and they are used up. Try again later.')
            if (!res.ok) throw new Error('GitHub is not answering. Try again in a minute.')
            const { body } = await res.json()
            // A function, because $ in a name would mean something.
            const copy = body.replace(/\[(year|yyyy)\]/g, () => `${new Date().getFullYear()}`).replace(/\[(fullname|name of copyright owner)\]/g, () => prefs.holder)
            return { copy, toast: `${title} copied. Save it as LICENSE.` }
          },
          actions: [
            { title: 'Copy SPDX Name', icon: 'tag', run: () => ({ copy: SPDX(key) }) },
            { title: 'Read Summary', icon: 'external', run: (ctx) => ctx.go(`https://choosealicense.com/licenses/${key}/`) },
          ],
        })),
      }),
    },
  ],
}

/** The name for package.json: MIT, Apache-2.0, GPL-3.0-only. */
const SPDX = (key) => (/gpl/.test(key) ? `${key.toUpperCase()}-only` : { unlicense: 'Unlicense', 'apache-2.0': 'Apache-2.0' }[key] ?? key.toUpperCase().replace('CLAUSE', 'Clause'))

export const demo = 'license'
export const live = 'https://api.github.com/licenses/mit'

const prefs = { holder: 'Ann & $1' }
const mock = {
  'https://api.github.com/licenses/mit': { body: 'MIT License\n\nCopyright (c) [year] [fullname]\n' },
  'https://api.github.com/licenses/apache-2.0': { body: 'brackets "[]"\nCopyright [yyyy] [name of copyright owner]' },
}
export const tests = [
  { mock, prefs: { holder: 'Lantern Labs' }, item: 0, then: { pick: 'MIT', preview: true, copies: 'MIT License\n\nCopyright (c) 2026 Lantern Labs\n' } },
  { mock, prefs, item: 0, rows: 12, then: { pick: 'MIT', copies: 'MIT License\n\nCopyright (c) 2026 Ann & $1\n', shows: 'Save it as LICENSE' } },
  { mock, prefs, item: 0, then: { pick: 'Apache', copies: 'brackets "[]"\nCopyright 2026 Ann & $1' } },
  { prefs, item: 0, select: 'GNU LGPL', action: 'SPDX', copies: 'LGPL-3.0-only' },
  { prefs, item: 0, select: 'BSD 2', action: 'SPDX', copies: 'BSD-2-Clause' },
  { prefs, item: 0, select: 'MIT', action: 'Read Summary', opens: 'https://choosealicense.com/licenses/mit/' },
  { mock: { 'https:': 403 }, prefs, item: 0, then: { pick: 'MIT', fails: '60 requests an hour' } },
  { mock: { 'https:': 500 }, prefs, item: 0, then: { pick: 'MIT', fails: 'GitHub is not answering' } },
]
