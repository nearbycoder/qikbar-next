const WHO = ['Owner', 'Group', 'Others']
const RIGHTS = ['read', 'write', 'run']

/** Octal digits, special bits first: "755" and "rwxr-xr-x" give "0755". */
function read(text) {
  const code = text.trim().replace(/^chmod\s+/i, '')
  if (/^[0-7]{3,4}$/.test(code)) return code.padStart(4, '0')
  const long = code.match(/^[-dlbcps]?((?:[r-][w-][xsStT-]){3})[.+@]?$/)?.[1]
  if (!long) return
  const digits = [0, 0, 0, 0]
  ;[...long].forEach((c, i) => {
    if (/[rwxst]/.test(c)) digits[1 + Math.floor(i / 3)] += 4 >> i % 3
    if (/[st]/i.test(c)) digits[0] += 4 >> Math.floor(i / 3)
  })
  return digits.join('')
}

function rows(text) {
  const mode = read(text)
  if (!mode) return []
  const [special, ...sets] = [...mode].map(Number)
  const symbols = sets.map((n, i) => {
    const x = special & (4 >> i) ? 'sst'[i] : ''
    return (n & 4 ? 'r' : '-') + (n & 2 ? 'w' : '-') + (n & 1 ? x || 'x' : x.toUpperCase() || '-')
  })
  const octal = mode.replace(/^0/, '')
  return [
    { title: octal, hint: 'Octal' },
    { title: symbols.join(''), hint: 'Symbols' },
    { title: `chmod ${octal} file`, hint: 'Command' },
    ...sets.map((n, i) => ({ title: `${WHO[i]}: ${RIGHTS.filter((_, b) => n & (4 >> b)).join(', ') || 'nothing'}`, hint: `${n}` })),
    ...['Runs as its owner (setuid)', 'Runs as its group (setgid)', 'Only owners delete files in it (sticky)'].flatMap((title, i) => (special & (4 >> i) ? [{ title, hint: `${4 >> i}` }] : [])),
  ].map((r) => ({ ...r, icon: 'lock', copy: r.title }))
}

export default {
  id: 'chmod-calculator',
  title: 'Chmod Calculator',
  about: 'Turn file permissions such as 755 into rwxr-xr-x and words, and back.',
  icon: 'lock',
  tags: ['Developer'],
  items: [
    {
      title: 'Calculate chmod',
      keywords: ['permissions', 'unix', 'linux', 'octal', 'rwx', '755', '644'],
      run: () => ({
        title: 'chmod',
        placeholder: '755 or rwxr-xr-x',
        empty: 'Type 755 or rwxr-xr-x. Read is 4, write 2, run 1.',
        wait: 0,
        list: rows,
      }),
    },
  ],
  sources: [{ title: 'chmod', top: true, match: /^(chmod [0-7]{3,4}|[-dlbcps]?(?!-+$)([r-][w-][xsStT-]){3}[.+@]?)$/, search: rows }],
}

export const demo = 'chmod 755'
export const tests = [
  { item: 0, rows: 0, shows: 'Read is 4' },
  { query: 'chmod 755', rows: 6, shows: ['rwxr-xr-x', 'Owner: read, write, run', 'Others: read, run'], then: { pick: 'chmod', copies: 'chmod 755 file' } },
  { query: '-rw-r--r--', first: '644' },
  { query: 'drwxr-xr-x@', first: '755' },
  { item: 0, type: 'drwxr-x---', first: '750' },
  { item: 0, type: '1777', shows: ['rwxrwxrwt', 'sticky'], rows: 7 },
  { item: 0, type: 'rwsr-Sr--', first: '6744' },
  { item: 0, type: '6744', check: ({ rows }) => rows.slice(-2).map((r) => r.hint).join() === '4,2' },
  { item: 0, type: '6744', shows: 'rwsr-Sr--' },
  { item: 0, type: '000', shows: ['---------', 'Owner: nothing'] },
  { item: 0, type: '789', rows: 0 },
  { query: '755', rows: 0 },
  { query: '---------', rows: 0 },
]
