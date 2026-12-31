const VERSION = /^[v=]*(\d+)\.(\d+)\.(\d+)(?:-([\da-z.-]+))?(?:\+[\da-z.-]+)?$/i

function parse(text) {
  const m = text.match(VERSION)
  if (!m) throw new Error(`“${text}” is not a full version. Type three numbers, such as 1.4.0 or 2.0.0-beta.1.`)
  return { text, n: m.slice(1, 4).map(Number), pre: m[4]?.split('.') }
}

/** semver.org, rule 11: a pre-release comes before its release, numbers before words. */
function compare(a, b) {
  for (let i = 0; i < 3; i++) if (a.n[i] !== b.n[i]) return a.n[i] - b.n[i]
  if (!a.pre || !b.pre) return !a.pre - !b.pre
  for (let i = 0; i < Math.max(a.pre.length, b.pre.length); i++) {
    const [x, y] = [a.pre[i], b.pre[i]]
    if (x === y) continue
    if (x === undefined || y === undefined) return x === undefined ? -1 : 1
    const [p, q] = [x, y].map((t) => /^\d+$/.test(t))
    return p && q ? x - y : p !== q ? (p ? -1 : 1) : x < y ? -1 : 1
  }
  return 0
}

function rows(query) {
  const all = query.split(/[\s,]+|<|>/).filter((t) => t && !/^(=|vs\.?|and)$/i.test(t)).map(parse).sort((a, b) => compare(b, a))
  return all.map((v, i) => {
    const older = all[i + 1]
    const at = older && v.n.findIndex((n, k) => n !== older.n[k])
    const kind = ['major', 'minor', 'patch'][at] ?? 'pre-release'
    const step = older && (!compare(v, older) ? `the same as ${older.text}` : at < 0 && !v.pre ? `the release after ${older.text}` : `a ${kind} step from ${older.text}`)
    return { id: `${i}`, title: v.text, subtitle: step, hint: all[1] && !i ? 'newest' : '', icon: 'tag', copy: v.text }
  })
}

export default {
  id: 'semver-compare',
  title: 'Semver Compare',
  about: 'Put versions in order and see if a step is major, minor or patch.',
  icon: 'tag',
  tags: ['Developer'],
  items: [
    {
      title: 'Compare Versions',
      keywords: ['semver', 'semantic versioning', 'sort', 'newest', 'latest', 'pre-release'],
      run: ({ selection }) => ({
        title: 'Compare Versions',
        placeholder: '1.9.0 1.10.0 2.0.0-beta.1',
        empty: 'Type two or more versions with spaces between them',
        // Half a version would be an error while typing.
        wait: 400,
        list: (query) => ((query ||= selection).trim() ? rows(query) : []),
        actions: [{ title: 'Copy Sorted List', icon: 'list', run: (ctx) => ({ copy: rows(ctx.query || ctx.selection).map((r) => r.title).join('\n') }) }],
      }),
    },
  ],
  sources: [{ title: 'Versions', match: /^v?\d+\.\d+\.\d+\S*( vs\.? | ?[<>]=? ?)v?\d+\.\d+\.\d+\S*$/i, search: rows }],
}

export const demo = '1.9.0 vs 1.10.0'
export const tests = [
  { item: 0, rows: 0, shows: 'Type two or more' },
  { query: demo, rows: 2, first: '1.10.0', shows: ['newest', 'a minor step from 1.9.0'] },
  // The order in rule 11 of semver.org.
  {
    item: 0,
    type: '1.0.0-rc.1 1.0.0 1.0.0-alpha.beta 1.0.0-beta.11 1.0.0-alpha 1.0.0-beta.2 1.0.0-alpha.1 1.0.0-beta',
    then: { action: 'Copy Sorted', copies: '1.0.0\n1.0.0-rc.1\n1.0.0-beta.11\n1.0.0-beta.2\n1.0.0-beta\n1.0.0-alpha.beta\n1.0.0-alpha.1\n1.0.0-alpha' },
  },
  { item: 0, type: '2.0.0, 1.9.9 v2.0.1', first: 'v2.0.1', shows: ['a patch step from 2.0.0', 'a major step from 1.9.9'], then: { pick: 0, copies: 'v2.0.1' } },
  { item: 0, type: '1.0.0+a 1.0.0+b', shows: 'the same as' },
  { item: 0, type: '1.0.0 1.0.0-rc.1 1.0.0-rc.0', shows: ['the release after 1.0.0-rc.1', 'a pre-release step from 1.0.0-rc.0'] },
  { item: 0, type: '1.2', fails: '“1.2” is not a full version' },
  { query: '3.5 > 2', rows: 0 },
  { item: 0, type: '1.9.0 1.10.0 2.0.0-beta.1 2.0.0 1.10.3', rows: 5, first: '2.0.0', shows: 'the release after 2.0.0-beta.1', preview: true },
]
