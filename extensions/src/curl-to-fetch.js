const LONG = { request: '-X', header: '-H', data: '-d', 'data-binary': '-d', form: '-F', user: '-u', cookie: '-b', 'user-agent': '-A', referer: '-e', 'upload-file': '-T', get: '-G', head: '-I' }
const HEADERS = { b: 'Cookie', A: 'User-Agent', e: 'Referer' }
// Other long options that take a value.
const WITH = /^(json|url|data-|form-|oauth2|output|max-|connect-|retry(-delay|-max-time)?$|write-|(pre|no)?proxy(-(user|header|cert|key))?$|cookie-|range|cert|key|cacert|resolve|limit-|dump-|unix-|aws-)/

/** Split like a shell: '…', "…", $'…', and backslashes. */
function split(text) {
  const out = []
  let word
  for (const [, next, ansi, single, double, escaped, plain, space] of text.matchAll(/(\\\r?\n)|\$'((?:\\[^]|[^'\\])*)'|'([^']*)'|"((?:\\[^]|[^"\\])*)"|\\([^])|((?:[^\s'"\\$]|\$(?!'))+|['"$])|(\s+)/g)) {
    if (next) continue
    if (space) {
      if (word !== undefined) out.push(word)
      word = undefined
    } else
      word =
        (word ?? '') +
        (ansi?.replace(/\\(?:u([\da-f]{4})|([^]))/gi, (_, u, c) => (c ? ({ n: '\n', r: '\r', t: '\t' }[c] ?? c) : String.fromCharCode(parseInt(u, 16)))) ?? single ?? double?.replace(/\\(?:\r?\n|([$`"\\]))/g, '$1') ?? escaped ?? plain)
  }
  return word === undefined ? out : [...out, word]
}

const file = (name) => `file /* ${name.replaceAll('*/', '')} */`

/** The code, and what is good to know about it. */
function convert(text) {
  if (/^curl[^\n]*\^("|\s*\n)/.test(text.trim())) throw new Error('Choose “Copy as cURL (bash)”, not cmd, in the browser')
  const words = split(text.trim().replace(/^\$\s+/, ''))
  if (words.shift() !== 'curl') throw new Error('Paste a command that starts with curl')
  const headers = {}
  const data = []
  let url, method, get, form, upload
  let by = '&'
  // The same header in other capitals is still the same.
  const find = (name) => Object.keys(headers).find((k) => k.toLowerCase() === name.toLowerCase()) ?? name
  const header = (name, value) => (headers[find(name)] = value)
  while (words.length) {
    let word = words.shift()
    // The next command does not belong to curl.
    if (/^([|&]+|;|>)$/.test(word)) break
    let name = word.match(/^--(.+)/)?.[1]
    let value
    if (LONG[name]) word = LONG[name]
    if (/^-[^-]/.test(word)) {
      // -sXPOST is -s, -X and POST.
      const at = word.search(/(?!^)[AbcCdDeEFHKmoPQrtTuUwxXyYz]/)
      const flags = word.slice(0, at < 0 ? 99 : at)
      if (/G/.test(flags)) get = true
      if (/I/.test(flags)) method ??= 'HEAD'
      if (at < 0) continue
      name = word[at]
      value = word.slice(at + 1) || undefined
    } else if (!name) {
      url ??= word
      continue
    }
    if (name[1] && !WITH.test(name)) continue
    value ??= words.shift() ?? ''
    if (name === 'X') method = value
    else if (name === 'H') {
      const [, key, sign, rest] = value.match(/^([^:;]+)([:;])\s*([^]*)$/) ?? []
      // “Name:” without a value takes a header away.
      if (rest || sign === ';') header(key, rest)
    } else if (name === 'json' || name === 'd') {
      if (value[0] === '@') upload = value.slice(1)
      data.push(value)
      if (name === 'json') {
        by = ''
        for (const key of ['Content-Type', 'Accept']) header(key, 'application/json')
      }
    } else if (/^data-(raw|ascii)$/.test(name)) data.push(value)
    else if (name === 'data-urlencode') data.push(value.replace(/^([^=]*=)?([^]*)$/, (_, key = '', v) => (key === '=' ? '' : key) + encodeURIComponent(v)))
    else if (/^(F|form-string)$/.test(name)) (form ??= []).push([value, name[1]])
    else if (name === 'u') header('Authorization', 'Basic ' + btoa(String.fromCharCode(...new TextEncoder().encode(value.replace(/^[^:]*$/, '$&:')))))
    else if (name === 'oauth2-bearer') header('Authorization', 'Bearer ' + value)
    // A cookie without = is the name of a file.
    else if (HEADERS[name] && (name !== 'b' || value.includes('='))) header(HEADERS[name], value)
    else if (name === 'T') {
      upload = value
      method ??= 'PUT'
    } else if (name === 'url') url = value
  }
  if (!url) throw new Error('This command has no address')
  // As curl does it.
  if (!/^[a-z]+:\/\//i.test(url)) url = 'http://' + url
  let body = data.join(by)
  if (get && body) {
    url += (url.includes('?') ? '&' : '?') + body
    body = ''
    data.length = 0
  }
  const type = headers[find('content-type')]
  if (data.length && !type) header('Content-Type', 'application/x-www-form-urlencoded')
  if (upload) body = ' '
  let code = upload ? file(upload) : JSON.stringify(body)
  if (/json/.test(type))
    try {
      // Indented code reads better. Numbers past 2^53 would change, so those stay text.
      const data = JSON.parse(body)
      if (!/\d{16}/.test(body)) code = `JSON.stringify(${JSON.stringify(data, null, 2).replaceAll('\n', '\n  ')})`
    } catch {}
  method ??= form || data.length ? 'POST' : 'GET'
  const lines = [method !== 'GET' && `method: ${JSON.stringify(method)}`, Object.keys(headers).length && `headers: ${JSON.stringify(headers, null, 2).replaceAll('\n', '\n  ')}`, body ? `body: ${code}` : form && 'body: form'].filter(Boolean)
  const parts = (form ?? []).map(([f, plain]) => {
    const [, name, rest] = f.match(/^([^=]*)=?([^]*)$/)
    return `form.append(${JSON.stringify(name)}, ${!plain && /^[@<]/.test(rest) ? file(rest.slice(1).replace(/;(type|filename)=.*$/, '')) : JSON.stringify(rest)})\n`
  })
  const note = (body || form) && /^(GET|HEAD)$/i.test(method) ? `**fetch sends no body with ${method}.** Try POST.\n\n` : ''
  const copy = `${form ? `const form = new FormData()\n${parts.join('')}\n` : ''}const response = await fetch(${JSON.stringify(url)}${lines.length ? `, {\n${lines.map((l) => `  ${l},\n`).join('')}}` : ''})\n`
  return { copy, note }
}

export default {
  id: 'curl-to-fetch',
  title: 'curl to fetch',
  about: 'Turn a curl command into JavaScript fetch code.',
  icon: 'terminal',
  tags: ['Developer'],
  items: [
    {
      title: 'Convert curl to fetch',
      keywords: ['javascript', 'http', 'request', 'api'],
      run: ({ selection }) => ({
        title: 'curl to fetch',
        button: 'Convert',
        form: [{ name: 'curl', label: 'curl command', type: 'textarea', value: selection, placeholder: "curl https://api.example.com -H 'Accept: application/json'" }],
        submit({ curl }) {
          const { copy, note } = convert(curl)
          return { title: 'fetch', detail: `${note}~~~~js\n${copy}~~~~\n\nBrowsers set Cookie, User-Agent and Referer themselves, so these need Node, Bun or Deno.`, copy }
        },
      }),
    },
  ],
}

export const demo = 'curl to fetch'
const curl = (curl, copies) => ({ item: 0, then: [{ submit: { curl } }, { enter: true, copies }] })
export const tests = [
  curl('curl example.com/a', 'const response = await fetch("http://example.com/a")\n'),
  curl(
    `curl 'https://x.example/api' \\\n  -X PUT -H 'content-type: application/json' --compressed \\\n  --data-raw '{"a":[1,"it'\\''s"]}'`,
    'const response = await fetch("https://x.example/api", {\n  method: "PUT",\n  headers: {\n    "content-type": "application/json"\n  },\n  body: JSON.stringify({\n    "a": [\n      1,\n      "it\'s"\n    ]\n  }),\n})\n',
  ),
  curl('curl -sS -u ann:pw -d a=1 --data-urlencode "b=x y" https://x.example', 'const response = await fetch("https://x.example", {\n  method: "POST",\n  headers: {\n    "Authorization": "Basic YW5uOnB3",\n    "Content-Type": "application/x-www-form-urlencoded"\n  },\n  body: "a=1&b=x%20y",\n})\n'),
  curl('curl -G -d q=1 -o out.txt "https://x.example/s?p=2"', 'const response = await fetch("https://x.example/s?p=2&q=1")\n'),
  curl('curl -F name=Ann -F pic=@a.png https://x.example', 'const form = new FormData()\nform.append("name", "Ann")\nform.append("pic", file /* a.png */)\n\nconst response = await fetch("https://x.example", {\n  method: "POST",\n  body: form,\n})\n'),
  // Several short options in one word, and options with values between them.
  curl('curl -sSLo out.txt -kXDELETE --max-redirs 5 -H "Accept:" https://x.example | jq -r .a', 'const response = await fetch("https://x.example", {\n  method: "DELETE",\n})\n'),
  curl("curl \\\n  -u 'jö' x$'\\'y'", 'const response = await fetch("http://x\'y", {\n  headers: {\n    "Authorization": "Basic asO2Og=="\n  },\n})\n'),
  curl('curl -d @a.json --oauth2-bearer T https://x.example', 'const response = await fetch("https://x.example", {\n  method: "POST",\n  headers: {\n    "Authorization": "Bearer T",\n    "Content-Type": "application/x-www-form-urlencoded"\n  },\n  body: file /* a.json */,\n})\n'),
  curl("curl --data-urlencode '=a b' https://x.example", /body: "a%20b"/),
  { item: 0, submit: { curl: 'curl -XGET localhost:9200/_search -d "{}"' }, shows: ['fetch sends no body with GET', 'http://localhost:9200'] },
  { item: 0, submit: { curl: 'curl ^"https://x.example^" ^\n  -H ^"a: b^"' }, fails: 'Copy as cURL (bash)' },
  { item: 0, submit: { curl: 'wget x' }, fails: 'starts with curl' },
  { item: 0, submit: { curl: 'curl -v' }, fails: 'no address' },
  {
    item: 0,
    submit: { curl: `curl https://api.example.com/orders -H 'Authorization: Bearer 4f9a2c' --json '{"item":"coffee","size":"large","quantity":2}'` },
    shows: ['method: "POST"', '"Authorization": "Bearer 4f9a2c"', '"quantity": 2'],
    then: { enter: true, copies: /api\.example\.com\/orders/, preview: true },
  },
]
