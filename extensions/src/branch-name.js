const FIX = /\b(fix(es)?|bugs?|crash\w*|errors?|broken|fail\w*|wrong|regression)\b/i

// An issue key such as ABC-123, but not UTF-8.
const KEY = /\b(?!(UTF|SHA|ISO|AES|RFC)-)[A-Z][A-Z\d]+-\d+\b/

function slug(title) {
  // The key goes first and keeps its capitals.
  const key = title.match(KEY)?.[0] ?? title.match(/#(\d+)/)?.[1]
  const words = title
    .replace(title.match(KEY)?.[0] ?? /#\d+/, '')
    .replace(/^\s*\[?(fix|bug|feat(ure)?|chore)\]?(\([^)]*\))?:/i, '')
    .normalize('NFKD')
    // é becomes e, but other scripts need their marks.
    .replace(/(?<=\p{Script=Latin})\p{M}+|['’]/gu, '')
    .normalize('NFC')
    .toLowerCase()
    .match(/[\p{L}\p{M}\p{N}]+/gu) ?? []
  let out = key ?? ''
  for (const w of words) {
    if (out && out.length + w.length >= 50) break
    out += (out && '-') + w
  }
  return out.slice(0, 60)
}

function rows(title) {
  const name = slug(title)
  if (!name) return []
  const kinds = FIX.test(title) ? ['fix/', 'feature/', 'chore/', ''] : ['feature/', 'fix/', 'chore/', '']
  return kinds.map((kind) => ({
    title: kind + name,
    icon: 'git',
    copy: kind + name,
    actions: [{ title: 'Copy git switch Command', icon: 'terminal', run: () => ({ copy: `git switch -c ${kind}${name}` }) }],
  }))
}

export default {
  id: 'branch-name',
  title: 'Branch Name',
  about: 'Turn the title of an issue into a git branch name.',
  icon: 'git',
  tags: ['Developer'],
  items: [
    {
      title: 'Make Branch Name',
      keywords: ['git', 'issue', 'ticket', 'jira', 'slug', 'checkout', 'switch'],
      run: ({ selection }) => ({
        title: 'Branch Name',
        placeholder: 'ABC-123 Fix the crash at login',
        empty: 'Type or paste the title of an issue',
        wait: 0,
        list: (query) => rows(query || selection),
      }),
    },
  ],
}

export const demo = 'branch name'
export const tests = [
  { item: 0, rows: 0, shows: 'Type or paste' },
  { item: 0, type: 'ABC-123 Fix the crash at login (iOS)', rows: 4, first: 'fix/ABC-123-fix-the-crash-at-login-ios', then: { action: 'git switch', copies: 'git switch -c fix/ABC-123-fix-the-crash-at-login-ios' } },
  { item: 0, type: "Don't show café twice · #42", first: 'feature/42-dont-show-cafe-twice', then: { pick: 3, copies: '42-dont-show-cafe-twice' } },
  { item: 0, type: 'Bug: totals', first: 'fix/totals' },
  { item: 0, type: 'Allow people to choose their own very long name for a workspace', first: 'feature/allow-people-to-choose-their-own-very-long-name' },
  { selection: 'Add search', item: 0, first: 'feature/add-search' },
  { item: 0, type: 'Read UTF-8 files', first: 'feature/read-utf-8-files' },
  { item: 0, type: 'App crashes on start', first: 'fix/app-crashes-on-start' },
  { item: 0, type: 'ガイドを追加', first: 'feature/ガイドを追加' },
  { item: 0, type: '???', rows: 0 },
]
