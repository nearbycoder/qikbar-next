const split = (text) => text.split(/[\s,]+/).filter(Boolean)
const NAME = 'Access-Control-'

function code({ origins, methods, headers, expose, age, credentials, as }) {
  const list = split(origins)
  const any = list[0] === '*'
  const always = [...(credentials ? [['Allow-Credentials', 'true']] : []), ...(expose ? [['Expose-Headers', split(expose).join(', ')]] : [])]
  const preflight = [['Allow-Methods', split(methods.toUpperCase()).join(', ')], ...(headers ? [['Allow-Headers', split(headers).join(', ')]] : []), ...(age || age === 0 ? [['Max-Age', String(age)]] : [])]

  if (as === 'Node or Express') {
    const set = (pad, rows) => rows.map(([k, v]) => `${pad}res.setHeader('${NAME}${k}', '${v}')\n`).join('')
    return `function cors(req, res, next) {
${any ? `  res.setHeader('${NAME}Allow-Origin', '*')\n${set('  ', always)}` : `  res.setHeader('Vary', 'Origin')
  if (${JSON.stringify(list)}.includes(req.headers.origin)) {
    res.setHeader('${NAME}Allow-Origin', req.headers.origin)
${set('    ', always)}  }
`}  if (req.method !== 'OPTIONS') return next()
${set('  ', preflight)}  res.statusCode = 204
  res.end()
}
`
  }
  if (as === 'nginx') {
    const first = [['Allow-Origin', any ? '*' : '$cors_origin'], ...always]
    const add = (pad, rows) => rows.map(([k, v]) => `${pad}add_header ${NAME}${k} "${v}" always;\n`).join('') + (any ? '' : `${pad}add_header Vary Origin always;\n`)
    // An "if" with its own add_header drops the outer ones, so they are repeated.
    return `${any ? '' : `# In the http block:\nmap $http_origin $cors_origin {\n${list.map((o) => `  "${o}" $http_origin;\n`).join('')}}\n\n# In the server block:\n`}location / {
  if ($request_method = OPTIONS) {
${add('    ', [...first, ...preflight])}    return 204;
  }
${add('  ', first)}}
`
  }
  const text = (rows) => rows.map(([k, v]) => `${NAME}${k}: ${v}\n`).join('')
  const each = `${list.length > 1 ? '# Send only the one that equals the Origin of the request\n' : ''}${text(list.map((o) => ['Allow-Origin', o]))}${any ? '' : 'Vary: Origin\n'}${text(always)}`
  return `# Every response\n${each}\n# The answer to OPTIONS (the preflight) also needs\n${text(preflight)}`
}

const check = (v, all) => (all.credentials && split(v).includes('*') ? 'With cookies, browsers ignore *. List them instead.' : /[^\w\s,*-]/.test(v) ? 'Separate them with commas' : '')

export default {
  id: 'cors-headers',
  title: 'CORS Headers',
  about: 'Build the headers that let other sites call your API, as text, Node or nginx.',
  icon: 'shield',
  tags: ['Developer'],
  items: [
    {
      title: 'Build CORS Headers',
      keywords: ['cross-origin', 'access-control-allow-origin', 'preflight', 'options', 'api'],
      run: () => ({
        title: 'CORS Headers',
        button: 'Build Headers',
        form: [
          {
            name: 'origins',
            label: 'Allowed origins',
            value: '*',
            help: 'Such as https://app.example.com, separated by commas. * is every site.',
            check: (v, all) => (v.trim() !== '*' ? (split(v)[0] && split(v).every((o) => URL.canParse(o) && new URL(o).origin === o) ? '' : 'Write each as https://example.com, without a path or a slash at the end') : check(v, all)),
          },
          { name: 'methods', label: 'Methods', value: 'GET, POST, PUT, PATCH, DELETE', check },
          { name: 'headers', label: 'Request headers', value: 'Content-Type, Authorization', optional: true, check },
          { name: 'expose', label: 'Response headers scripts may read', placeholder: 'X-Total-Count', optional: true, check },
          { name: 'age', label: 'Seconds to remember the preflight', type: 'number', value: 7200, optional: true, help: 'Chrome uses at most 7200, Firefox 86400.' },
          { name: 'credentials', label: 'Allow cookies and other credentials', type: 'checkbox' },
          { name: 'as', label: 'Write as', type: 'select', value: 'Headers', options: ['Headers', 'Node or Express', 'nginx'] },
        ],
        submit(values) {
          const copy = code(values)
          return { title: 'Result', detail: '```\n' + copy + '```', copy }
        },
      }),
    },
  ],
}

export const demo = 'cors headers'
export const tests = [
  {
    item: 0,
    then: [
      { submit: {} },
      { enter: true, copies: '# Every response\nAccess-Control-Allow-Origin: *\n\n# The answer to OPTIONS (the preflight) also needs\nAccess-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE\nAccess-Control-Allow-Headers: Content-Type, Authorization\nAccess-Control-Max-Age: 7200\n' },
    ],
  },
  { item: 0, then: { submit: { origins: 'https://a.example', methods: 'get', headers: '', age: '', credentials: true }, shows: ['Allow-Origin: https://a.example\nVary: Origin\nAccess-Control-Allow-Credentials: true', 'Allow-Methods: GET'], hides: ['Max-Age', 'Allow-Headers', 'Send only'] } },
  {
    name: 'the Node code works',
    item: 0,
    then: [
      { submit: { origins: 'https://a.example, https://b.example', expose: 'X-Total-Count', credentials: true, as: 'Node or Express' } },
      {
        enter: true,
        copies(text) {
          const cors = (0, eval)(`(${text})`)
          const call = (method, origin) => {
            const sent = {}
            cors({ method, headers: { origin } }, { setHeader: (k, v) => (sent[k] = v), end: () => (sent.end = true) }, () => (sent.next = true))
            return sent
          }
          const good = call('GET', 'https://b.example')
          const bad = call('GET', 'https://c.example')
          return good['Access-Control-Allow-Origin'] === 'https://b.example' && good.next && !good.end && !bad['Access-Control-Allow-Origin'] && bad.Vary === 'Origin' && call('OPTIONS', 'https://a.example').end
        },
      },
    ],
  },
  { item: 0, then: { submit: { age: 0 }, shows: 'Max-Age: 0' } },
  { item: 0, then: { submit: { origins: 'https://a.example', as: 'nginx' }, shows: ['"https://a.example" $http_origin;', 'add_header Access-Control-Allow-Origin "$cors_origin" always;', 'return 204;'] } },
  { item: 0, then: { submit: { credentials: true }, shows: 'With cookies, browsers ignore *' } },
  { item: 0, then: { submit: { origins: 'example.com/' }, shows: 'Write each as https://example.com' } },
  { item: 0, then: [{ submit: { origins: 'https://app.example.com', credentials: true } }, { enter: true, preview: true, copies: /^# Every response\nAccess-Control-Allow-Origin: https:\/\/app\.example\.com\nVary: Origin\n/ }] },
]
