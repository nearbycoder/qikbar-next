function parse(text, typed) {
  const table = () => Object.create(null)
  const root = table()
  let here = root
  for (const [i, raw] of text.split(/\r?\n/).entries()) {
    const line = raw.trim()
    if (!line || /^[;#]/.test(line)) continue
    const section = line.match(/^\[(.+?)\]\s*([;#].*)?$/)?.[1]
    if (section) {
      here = root[section.trim()] ??= table()
      if (Object(here) !== here) throw new Error(`Line ${i + 1}: ${section} already has a value`)
      continue
    }
    const [, key, sign, rest] = line.match(/^([^=:]+?)\s*(?:([=:])\s*(.*))?$/) ?? []
    if (!key || line[0] === '[') throw new Error(`Line ${i + 1}: write key = value`)
    const quoted = rest?.match(/^(["'])(.*?)\1\s*([;#].*)?$/)?.[2]
    let value = quoted ?? (rest ?? '').replace(/\s+[;#].*$/, '')
    if (typed && quoted === undefined) {
      if (!sign || /^(true|yes|on)$/i.test(value)) value = true
      else if (/^(false|no|off)$/i.test(value)) value = false
      else if (/^-?(0|[1-9]\d{0,14})(\.\d+)?$/.test(value)) value = Number(value)
    }
    const name = key.replace(/\[\]$/, '')
    here[name] = name in here ? [here[name], value].flat() : name === key ? value : [value]
  }
  return root
}

export default {
  id: 'ini-to-json',
  title: 'INI to JSON',
  about: 'Turn INI files, such as .gitconfig and php.ini, into JSON.',
  icon: 'convert',
  tags: ['Data'],
  items: [
    {
      title: 'Convert INI to JSON',
      keywords: ['parse', 'config', 'gitconfig', 'cfg'],
      run: ({ selection }) => ({
        title: 'INI to JSON',
        button: 'Convert',
        form: [
          { name: 'ini', label: 'INI', type: 'textarea', value: selection, placeholder: '[server]\nport = 8080' },
          { name: 'typed', label: 'Turn numbers, yes and no into values', type: 'checkbox', value: true },
        ],
        submit({ ini, typed }) {
          const copy = JSON.stringify(parse(ini, typed), null, 2)
          return { title: 'JSON', detail: `~~~~json\n${copy}\n~~~~`, copy }
        },
      }),
    },
  ],
}

export const demo = 'ini to json'

const ini = (ini, value, typed = true) => ({ item: 0, then: [{ submit: { ini, typed } }, { enter: true, copies: JSON.stringify(value, null, 2) }] })
export const tests = [
  ini('; note\nroot = true\n[server]\nport=8080 ; web\nhost: "a;b"\nurl = http://x/?a=1#top\n[remote "origin"]\nfetch = a\nfetch = b', { root: true, server: { port: 8080, host: 'a;b', url: 'http://x/?a=1#top' }, 'remote "origin"': { fetch: ['a', 'b'] } }),
  ini('a[] = 1\nb = 007\nc = Off\nd\ne =\nf = "5"', { a: [1], b: '007', c: false, d: true, e: '', f: '5' }),
  ini('a = 1\nb = yes', { a: '1', b: 'yes' }, false),
  { item: 0, submit: { ini: '[ok]\n= 5' }, fails: 'Line 2: write key = value' },
  { item: 0, submit: { ini: '[broken\n' }, fails: 'Line 1' },
  {
    item: 0,
    submit: { ini: 'name = Notes\n\n[database]\nhost = localhost\nport = 5432\nssl = on\n\n[mail]\nfrom = hello@example.com\nretries = 3' },
    shows: ['"port": 5432', '"ssl": true', '"from": "hello@example.com"'],
    then: { enter: true, copies: /^{\n  "name": "Notes"/, preview: true },
  },
]
