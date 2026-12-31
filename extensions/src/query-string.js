const row = (title, hint, copy, id = hint) => ({ id, title: title.slice(0, 200) || '(empty)', hint, icon: 'link', copy })

function parse(text) {
  const query = text.trim().replace(/^([a-z][a-z\d+.-]*:\/\/[^?#]*|[^?#=&]*)\?|#.*$/gi, '')
  const pairs = [...new URLSearchParams(query)]
  if (!pairs.length || !/[=&]/.test(query)) return []
  const all = Object.create(null)
  for (const [k, v] of pairs) all[k] = Object.hasOwn(all, k) ? [all[k], v].flat() : v
  const json = JSON.stringify(all, null, 2)
  return [...pairs.map(([k, v], i) => ({ ...row(v, k, v, `${i}`), icon: 'tag' })), { ...row(JSON.stringify(all), 'JSON', json), icon: 'braces' }]
}

function build(text) {
  const out = new URLSearchParams()
  const add = (key, value) => {
    if (Array.isArray(value)) value.forEach((v) => add(key, v))
    else if (value != null) out.append(key, typeof value === 'object' ? JSON.stringify(value) : value)
  }
  if (/^\s*\{/.test(text)) {
    let data
    try {
      data = JSON.parse(text)
    } catch (e) {
      throw new Error('This JSON has a mistake: ' + e.message)
    }
    for (const k in data) add(k, data[k])
  } else
    for (const line of text.split('\n').filter((l) => l.trim())) {
      const [, key, value] = line.match(/^\s*([^=:]+?)\s*[=:]\s*(.*?)\s*$/) ?? []
      if (!key) throw new Error(`Write name = value instead of “${line.trim()}”`)
      add(key, value)
    }
  return '?' + out
}

export default {
  id: 'query-string',
  title: 'Query String',
  about: 'Read the parameters of a link, or build a query string from a list or JSON.',
  icon: 'link',
  tags: ['Data'],
  items: [
    {
      title: 'Parse Query String',
      keywords: ['url', 'parameters', 'search params', 'decode', 'json'],
      run: ({ selection }) => ({
        title: 'Parse Query String',
        placeholder: '?a=1&b=2, or a whole link',
        empty: 'Type or paste a query string such as ?a=1&b=2',
        wait: 0,
        list: (query) => parse(query || selection),
      }),
    },
    {
      title: 'Build Query String',
      icon: 'edit',
      keywords: ['url', 'parameters', 'encode', 'json'],
      run: () => ({
        title: 'Build Query String',
        button: 'Build and Copy',
        form: [{ name: 'text', label: 'Parameters', type: 'textarea', placeholder: 'q = black & white\npage = 2', help: 'One name = value per line, or a JSON object.' }],
        submit({ text }) {
          const copy = build(text)
          return { copy, toast: `Copied ${copy.length > 60 ? copy.slice(0, 60) + '…' : copy}` }
        },
      }),
    },
  ],
}

export const demo = 'parse query string'
export const tests = [
  { item: 0, rows: 0, shows: 'Type or paste' },
  { item: 0, type: 'https://x.example/s?q=black+%26%20white&tag=a&tag=b&e=#top', rows: 5, first: 'black & white', shows: ['(empty)', '{"q":"black & white","tag":["a","b"],"e":""}'], then: { pick: 0, copies: 'black & white' } },
  { item: 0, type: '?a=1', pick: '{"a"', copies: '{\n  "a": "1"\n}' },
  { item: 0, type: 'back=/x?y=1&__proto__=2', rows: 3, first: '/x?y=1', shows: '{"back":"/x?y=1","__proto__":"2"}' },
  { item: 0, type: 'https://x.example/a=b?c=1', rows: 2, first: '1' },
  { item: 0, type: 'hello', rows: 0 },
  { item: 1, submit: { text: 'q = black & white\npage: 2\n\nq = é' }, copies: '?q=black+%26+white&page=2&q=%C3%A9' },
  { item: 1, submit: { text: '{"a":1,"b":[1,2],"c":null,"d":{"e":true}}' }, copies: '?a=1&b=1&b=2&d=%7B%22e%22%3Atrue%7D' },
  { item: 1, submit: { text: 'nothing here' }, fails: 'Write name = value' },
  { item: 1, submit: { text: '{a}' }, fails: 'This JSON has a mistake' },
  { item: 0, type: 'https://shop.example/search?q=running+shoes&size=42&sort=price', rows: 4, first: 'running shoes', shows: '"size":"42"', preview: true },
]
