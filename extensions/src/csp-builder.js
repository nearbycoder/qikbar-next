const QUOTED = /^'?(self|none|unsafe-inline|unsafe-eval|wasm-unsafe-eval|unsafe-hashes|strict-dynamic|report-sample|nonce-[\w+/=-]+|sha(?:256|384|512)-[\w+/=-]+)'?$/i
const HOST = /^(\*|[a-z][a-z\d+.-]*:|([a-z][a-z\d+.-]*:\/\/)?(\*\.)?[\w-]+(\.[\w-]+)*(:(\d+|\*))?(\/[^\s;,]*)?)$/i
const split = (text) => text.split(/[\s,]+/).filter(Boolean)
/** People forget the quotes around self and the other keywords. */
const sources = (text) => split(text).map((s) => s.replace(QUOTED, "'$1'")).join(' ')

const check = (text) => {
  const bad = split(text).find((s) => !QUOTED.test(s) && !HOST.test(s))
  if (bad) return `“${bad}” is not a source. Use self, data: or https://cdn.example.com`
  return split(text)[1] && split(text).some((s) => /^'?none'?$/i.test(s)) ? 'none can’t be combined with anything' : ''
}

const FIELDS = 'default|Everything else|self|script|Scripts|self|style|Styles|self|img|Images|self data:|font|Fonts|self|connect|fetch and WebSocket|self|frame|Embedded frames|none|frame-ancestors|Sites that may embed this page|none'.split('|')

function policy(values, meta) {
  const list = [['default-src', sources(values.default)]]
  // A directive equal to default-src adds nothing.
  for (const key of ['script', 'style', 'img', 'font', 'connect', 'frame']) if (sources(values[key]) !== list[0][1]) list.push([`${key}-src`, sources(values[key])])
  list.push(['object-src', "'none'"], ['base-uri', "'self'"], ['form-action', "'self'"])
  if (!meta) list.push(['frame-ancestors', sources(values['frame-ancestors'])])
  return list.map((d) => d.join(' ')).join('; ')
}

export default {
  id: 'csp-builder',
  title: 'CSP Builder',
  about: 'Build a Content-Security-Policy header from the places your site loads from.',
  icon: 'shield',
  tags: ['Developer'],
  items: [
    {
      title: 'Build Content Security Policy',
      keywords: ['csp', 'header', 'xss', 'script-src', 'security'],
      run: () => ({
        title: 'Content Security Policy',
        button: 'Build Policy',
        form: [
          ...FIELDS.flatMap((name, i) => (i % 3 ? [] : [{ name, label: FIELDS[i + 1], value: FIELDS[i + 2], check, help: i ? undefined : 'self, none, data: or addresses such as https://cdn.example.com' }])),
          { name: 'as', label: 'Write as', type: 'select', value: 'Header', options: ['Header', 'Header that only reports', 'Meta tag', 'nginx'] },
        ],
        submit(values) {
          const { as } = values
          const text = policy(values, as === 'Meta tag')
          const name = 'Content-Security-Policy'
          const copy =
            as === 'Meta tag' ? `<meta http-equiv="${name}" content="${text}">` : as === 'nginx' ? `add_header ${name} "${text}" always;` : `${name}${as === 'Header' ? '' : '-Report-Only'}: ${text}`
          const notes = [
            /'unsafe-(inline|eval)/.test(sources(values.script)) && '`unsafe-inline` and `unsafe-eval` let injected scripts run. A nonce or hash is safer.',
            as === 'Meta tag' && 'A meta tag can’t say who may embed the page, so that part is left out.',
            as.endsWith('reports') && 'Nothing is blocked. Problems appear in the browser’s console.',
          ].filter(Boolean)
          return { title: name, detail: ['```\n' + copy + '\n```', ...notes].join('\n\n'), copy }
        },
      }),
    },
  ],
}

export const demo = 'content security policy'
export const tests = [
  {
    item: 0,
    then: [
      { submit: {} },
      { enter: true, copies: "Content-Security-Policy: default-src 'self'; img-src 'self' data:; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'" },
    ],
  },
  { item: 0, then: { submit: { script: "'self', nonce-abc123 https://cdn.example.com", style: 'self unsafe-inline', as: 'nginx' }, shows: ["script-src 'self' 'nonce-abc123' https://cdn.example.com;", "style-src 'self' 'unsafe-inline';", 'add_header Content-Security-Policy "default-src'], hides: 'safer' } },
  { item: 0, then: { submit: { script: 'self unsafe-inline', as: 'Meta tag' }, shows: ['<meta http-equiv="Content-Security-Policy" content="default-src', 'A nonce or hash is safer', 'left out'], hides: 'frame-ancestors' } },
  { item: 0, then: { submit: { script: 'self wasm-unsafe-eval' }, shows: "'wasm-unsafe-eval'", hides: 'safer' } },
  { item: 0, then: { submit: { as: 'Header that only reports' }, shows: ['Content-Security-Policy-Report-Only: default', 'Nothing is blocked'] } },
  { item: 0, then: { submit: { img: 'self; https://x.example' }, shows: '“self;” is not a source' } },
  { item: 0, then: { submit: { font: 'none https://x.example' }, shows: 'can’t be combined' } },
  { item: 0, then: [{ submit: { script: 'self https://cdn.example.com', font: 'self https://fonts.example.com' } }, { enter: true, preview: true, copies: /script-src 'self' https:\/\/cdn\.example\.com; .*font-src 'self' https:\/\/fonts\.example\.com/ }] },
]
