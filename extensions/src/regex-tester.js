/** Also runs in a worker, so it uses nothing from outside. */
const find = ({ source, flags, text }) => [...text.matchAll(new RegExp(source, flags))].map((m) => ({ at: m.index, all: m[0], groups: [...m.slice(1).map((g, n) => [n + 1, g]), ...Object.entries(m.groups ?? {})] }))

/** A pattern such as (a+)+$ can take years. In a worker it can be stopped, and the page stays usable. */
const search = (job, signal) =>
  new Promise((done, fail) => {
    let worker, url
    const end = (then) => {
      worker?.terminate()
      URL.revokeObjectURL(url)
      clearTimeout(timer)
      then?.()
    }
    const timer = setTimeout(() => end(() => fail(new Error('This pattern takes too long on this text. Look for a repeat inside a repeat, such as (a+)+'))), 2000)
    // Some pages allow no workers.
    const here = () => end(() => done(find(job)))
    try {
      url = URL.createObjectURL(new Blob([`onmessage=(e)=>postMessage((${find})(e.data))`]))
      worker = new window.Worker(url)
      worker.onmessage = (e) => end(() => done(e.data))
      worker.onerror = here
      worker.postMessage(job)
      signal?.addEventListener('abort', () => end(() => done([])))
    } catch {
      here()
    }
  })

function matches(query, text, signal) {
  const [, source, flags] = query.match(/^\/(.+)\/([dgimsuvy]*)$/s) ?? [0, query, '']
  const job = { source, flags: flags.replace('g', '') + 'g', text }
  try {
    new RegExp(source, job.flags)
  } catch (e) {
    throw new Error(e.message)
  }
  return search(job, signal)
}

async function rows(query, text, signal) {
  let line = 1
  let from = 0
  return (await matches(query, text, signal)).slice(0, 500).map(({ at, all, groups }, i) => {
    line += text.slice(from, at).split('\n').length - 1
    from = at
    return {
      id: `${i}`,
      title: all.slice(0, 200).trim() || (all ? '(space)' : '(empty match)'),
      subtitle: groups.map(([n, g]) => `${n}: ${g ?? 'none'}`).join('  ').slice(0, 80),
      hint: `line ${line}, at ${at}`,
      icon: 'search',
      copy: all,
    }
  })
}

const tester = (text) => ({
  title: `Regex on ${text.length.toLocaleString()} characters`,
  placeholder: String.raw`\d+, or /pattern/i with flags`,
  empty: 'No match. Type a pattern, or /pattern/i with flags.',
  wait: 60,
  async *list(query, { signal }) {
    try {
      yield query ? await rows(query, text, signal) : []
    } catch (error) {
      // The rows of the last pattern would hide the message.
      yield []
      throw error
    }
  },
  actions: [{ title: 'Copy All Matches', icon: 'list', run: async (ctx) => ({ copy: (await matches(ctx.query, text)).map((m) => m.all).join('\n') }) }],
})

export default {
  id: 'regex-tester',
  title: 'Regex Tester',
  about: 'Try a regular expression on your text and see each match and group as you type.',
  icon: 'search',
  tags: ['Developer'],
  items: [
    {
      title: 'Test Regex',
      keywords: ['regular expression', 'regexp', 'match', 'groups', 'pattern', 'extract'],
      run: ({ selection }) =>
        selection
          ? tester(selection)
          : { title: 'Test Regex', button: 'Next: Pattern', form: [{ name: 'text', label: 'Text to search', type: 'textarea' }], submit: ({ text }) => tester(text) },
    },
  ],
}

export const demo = 'regex tester'
const text = 'Ann 1990\nBob 2001'
export const tests = [
  { selection: 'Kickoff is on 2026-02-03.\nThe draft is due 2026-02-17, the final 2026-03-02.\nLaunch: 2026-03-24', item: 0, type: '(\\d{4})-(\\d\\d)-(\\d\\d)', preview: true, rows: 4, first: '2026-02-03', shows: ['line 2', 'line 3'] },
  { item: 0, submit: { text }, rows: 0, shows: ['Regex on 17 characters', 'No match'], then: [{ type: '\\d+', rows: 2, first: '1990', shows: ['line 1, at 4', 'line 2, at 13'] }, { pick: 1, copies: '2001' }] },
  { selection: text, item: 0, type: '/(?<name>[a-z]+) (\\d)(x)?/i', rows: 2, shows: '1: Ann  2: 1  3: none  name: Ann', then: { action: 'Copy All', copies: 'Ann 1\nBob 2' } },
  { selection: text, item: 0, type: '(', fails: 'Invalid regular expression' },
  { selection: text, item: 0, type: '^', rows: 1, first: '(empty match)' },
  { selection: text, item: 0, type: '/^B/m', rows: 1 },
  // Not a pattern with the flags b, i and n.
  { selection: 'cd /usr/bin', item: 0, type: '/usr/bin', rows: 1 },
  { selection: 'a\n'.repeat(600), item: 0, type: 'a', rows: 500, shows: 'line 500, at 998', then: { action: 'Copy All', copies: (t) => t.split('\n').length === 600 } },
]
