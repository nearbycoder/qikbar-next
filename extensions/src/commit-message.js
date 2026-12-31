const TYPES = {
  feat: 'a new feature',
  fix: 'a bug fix',
  docs: 'only documentation',
  refactor: 'same behavior, better code',
  perf: 'faster',
  test: 'only tests',
  build: 'build or dependencies',
  ci: 'continuous integration',
  style: 'only formatting',
  chore: 'anything else',
  revert: 'takes back a commit',
}

export default {
  id: 'commit-message',
  title: 'Commit Message',
  about: 'Write a Conventional Commit, with scope, breaking change and issue.',
  icon: 'git',
  tags: ['Developer'],
  items: [
    {
      title: 'Write Commit Message',
      keywords: ['git', 'conventional commits', 'feat', 'fix', 'changelog'],
      run: () => ({
        title: 'Commit Message',
        button: 'Copy Message',
        form: [
          { name: 'type', label: 'Type', type: 'select', value: 'feat', options: Object.entries(TYPES).map(([value, about]) => ({ title: `${value}: ${about}`, value })) },
          { name: 'scope', label: 'Scope', placeholder: 'api', optional: true, check: (v) => (/[\s()]/.test(v.trim()) ? 'One word, such as api or login-form' : '') },
          { name: 'summary', label: 'Summary', placeholder: 'add search to the order list', check: (v, all) => (header(all).length > 72 ? `The first line has ${header(all).length} characters. Keep it to 72.` : '') },
          { name: 'body', label: 'Why?', type: 'textarea', optional: true },
          { name: 'breaking', label: 'What breaks?', placeholder: 'the limit parameter is gone', optional: true },
          { name: 'issue', label: 'Closes issue', placeholder: '123', optional: true },
        ],
        submit(all) {
          const { body, breaking, issue } = all
          const footer = [breaking.trim() && `BREAKING CHANGE: ${breaking.trim()}`, issue.trim() && `Closes ${issue.trim().replace(/^(?=\d)/, '#')}`].filter(Boolean).join('\n')
          return { copy: [header(all), body.trim(), footer].filter(Boolean).join('\n\n'), toast: 'Commit message copied' }
        },
      }),
    },
  ],
}

function header({ type, scope, summary, breaking }) {
  return `${type}${scope.trim() && `(${scope.trim()})`}${breaking.trim() && '!'}: ${summary.trim().replace(/\.$/, '')}`
}

export const demo = 'commit message'
export const tests = [
  { item: 0, submit: { scope: 'search', summary: 'filter results by date', body: 'Old posts hid the new ones.', issue: '42' }, copies: 'feat(search): filter results by date\n\nOld posts hid the new ones.\n\nCloses #42', preview: true },
  { item: 0, submit: { summary: 'add search. ' }, copies: 'feat: add search', shows: 'Commit message copied' },
  { item: 0, submit: { type: 'fix', scope: 'api', summary: 'drop limit', body: 'Nobody used it.', breaking: 'limit is gone', issue: '12' }, copies: 'fix(api)!: drop limit\n\nNobody used it.\n\nBREAKING CHANGE: limit is gone\nCloses #12' },
  { item: 0, submit: { summary: 'x', issue: 'ABC-7' }, copies: 'feat: x\n\nCloses ABC-7' },
  { item: 0, submit: { summary: 'x'.repeat(67) }, shows: 'has 73 characters' },
  { item: 0, submit: { summary: 'x', scope: 'two words' }, shows: 'One word' },
  { item: 0, submit: { scope: 'x' }, shows: 'Summary: Required' },
]
