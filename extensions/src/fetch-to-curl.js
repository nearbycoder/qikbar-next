/** Reads the arguments of a fetch call without running any code. Variables become <name>. */
function parse(text) {
  let at = text.search(/\bfetch\s*\(/)
  if (at < 0) throw new Error('Paste code with a fetch(…) call')
  const eat = (re) => {
    // Spaces and comments may stand anywhere.
    const gap = /(?:\s|\/\/[^\n]*|\/\*[^]*?\*\/)*/y
    gap.lastIndex = at
    gap.exec(text)
    re.lastIndex = gap.lastIndex
    const m = re.exec(text)
    if (m) at = re.lastIndex
    return m
  }
  const string = () => {
    const m = eat(/"((?:\\[^]|[^"\\])*)"|'((?:\\[^]|[^'\\])*)'|`((?:\\[^]|[^`\\])*)`/y)
    return m && (m[1] ?? m[2] ?? m[3]).replace(/\\(?:u([\da-f]{4})|x([\da-f]{2})|([^]))/gi, (_, u, x, c) => (c ? ({ n: '\n', r: '\r', t: '\t', '\n': '' }[c] ?? c) : String.fromCharCode(parseInt(u ?? x, 16))))
  }
  const list = (end) => {
    const out = []
    while (!eat(end)) {
      out.push(value())
      if (!eat(/,/y) && !eat(new RegExp(`(?=${end.source})`, 'y'))) throw new Error(`I don’t understand “${text.slice(at, at + 30).trim()}”`)
    }
    return out
  }
  const value = () => {
    const text = string()
    if (text != null) return text
    if (eat(/\[/y)) return list(/]/y)
    if (eat(/\{/y)) {
      const out = {}
      while (!eat(/}/y)) {
        const key = string() ?? eat(/[\w$]+/y)?.[0]
        if (key === undefined) throw new Error('I can’t read the options of this fetch call')
        out[key] = eat(/:/y) ? value() : `<${key}>`
        eat(/,/y)
      }
      return out
    }
    const word = eat(/(?:new\s+)?[\w$.-]+/y)?.[0]
    if (!word) throw new Error('I can’t read this fetch call')
    if (eat(/\(/y)) {
      const [first] = list(/\)/y)
      return word === 'JSON.stringify' ? JSON.stringify(first) : /URLSearchParams$/.test(word) ? `${new URLSearchParams(first)}` : (first ?? `<${word}>`)
    }
    return word === 'undefined' ? undefined : /^(true|false|null)$/.test(word) ? JSON.parse(word) : /^-?\d/.test(word) ? Number(word) : `<${word}>`
  }
  eat(/fetch\s*\(/y)
  return list(/\)/y)
}

const quote = (text) => `'${`${text}`.replaceAll("'", `'\\''`)}'`

function convert(text) {
  const [url, options = {}] = parse(text)
  if (typeof options === 'string') throw new Error(`Replace ${options.slice(1, -1)} with the options themselves: { method: … }`)
  const { method, headers = {}, body } = options
  const verb = /^[a-z]+$/i.test(method ?? 'GET') ? (method ?? 'GET').toUpperCase() : quote(method)
  const lines = [`curl ${quote(url)}`]
  // Without it, curl reads [1-3] and {a,b} as lists of addresses.
  if (/[[\]{}]/.test(url)) lines.push('--globoff')
  if (verb === 'HEAD') lines.push('--head')
  else if (verb !== (body == null ? 'GET' : 'POST')) lines.push(`-X ${verb}`)
  const all = typeof headers === 'string' ? [] : Array.isArray(headers) ? headers : Object.entries(headers)
  if (typeof headers === 'string') lines.push(`-H ${quote(headers)}`)
  // Fetch says that a text is plain text, and curl would say that it is a form.
  else if (typeof body === 'string' && body[0] !== '<' && !/body['"]?\s*:\s*new\s+URLSearchParams/.test(text) && !all.some(([k]) => /^content-type$/i.test(k))) all.push(['Content-Type', 'text/plain;charset=UTF-8'])
  for (const [name, value] of all) lines.push(`-H ${quote(`${name}: ${value}`)}`)
  if (body != null) lines.push(`--data-raw ${quote(typeof body === 'object' ? JSON.stringify(body) : body)}`)
  return lines.join(' \\\n  ')
}

export default {
  id: 'fetch-to-curl',
  title: 'fetch to curl',
  about: 'Turn a JavaScript fetch call into a curl command. The code is read, not run.',
  icon: 'terminal',
  tags: ['Developer'],
  items: [
    {
      title: 'Convert fetch to curl',
      keywords: ['javascript', 'http', 'request', 'command', 'devtools'],
      run: ({ selection }) => ({
        title: 'fetch to curl',
        button: 'Convert',
        form: [{ name: 'code', label: 'fetch call', type: 'textarea', value: selection, placeholder: "fetch('https://api.example.com', { method: 'POST' })", help: 'Browsers add cookies themselves, so they are not in the result.' }],
        submit({ code }) {
          const copy = convert(code)
          return { title: 'curl', detail: `~~~~sh\n${copy}\n~~~~`, copy }
        },
      }),
    },
  ],
}

export const demo = 'fetch to curl'
const code = (code, copies) => ({ item: 0, then: [{ submit: { code } }, { enter: true, copies }] })
export const tests = [
  code("fetch('https://x.example/a?b=1')", "curl 'https://x.example/a?b=1'"),
  code(
    'const res = await fetch("https://x.example", {\n  "headers": { "accept": "*/*", authorization: `Bearer ${token}`, },\n  // why\n  "body": "{\\"a\\":\\"it\'s\\"}",\n  "method": "POST", mode: "cors"\n});',
    "curl 'https://x.example' \\\n  -H 'accept: */*' \\\n  -H 'authorization: Bearer ${token}' \\\n  -H 'Content-Type: text/plain;charset=UTF-8' \\\n  --data-raw '{\"a\":\"it'\\''s\"}'",
  ),
  code('fetch(url, { method: "put", headers: new Headers({ A: "b" }), body: JSON.stringify({ a: [1, true, null], name }) })', `curl '<url>' \\\n  -X PUT \\\n  -H 'A: b' \\\n  -H 'Content-Type: text/plain;charset=UTF-8' \\\n  --data-raw '{"a":[1,true,null],"name":"<name>"}'`),
  code("fetch('/x', { method: 'HEAD' })", "curl '/x' \\\n  --head"),
  code("fetch('/x', { method: 'POST', body: new URLSearchParams({ q: 'a b' }) })", "curl '/x' \\\n  --data-raw 'q=a+b'"),
  code("fetch('/x?a[]=1', { method: verb, headers, body: undefined })", "curl '/x?a[]=1' \\\n  --globoff \\\n  -X '<verb>' \\\n  -H '<headers>'"),
  { item: 0, submit: { code: 'fetch(url, options)' }, fails: 'Replace options with the options themselves' },
  { item: 0, submit: { code: 'axios.get("/")' }, fails: 'Paste code with a fetch' },
  { item: 0, submit: { code: 'fetch("/a" + b)' }, fails: 'I don’t understand “+ b)”' },
  {
    item: 0,
    submit: { code: "fetch('https://api.example.com/orders', {\n  method: 'POST',\n  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },\n  body: JSON.stringify({ product: 'Desk lamp', quantity: 2 }),\n})" },
    then: { enter: true, preview: true, copies: `curl 'https://api.example.com/orders' \\\n  -H 'Content-Type: application/json' \\\n  -H 'Authorization: Bearer \${token}' \\\n  --data-raw '{"product":"Desk lamp","quantity":2}'` },
  },
]
