const TOKEN = /^(?:bearer\s+)?(ey[\w-]+)\.(ey[\w-]*)\.([\w-]*)$/i

const read = (part) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(part.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt())))

function relative(seconds) {
  const [unit, size] = [['day', 86400], ['hour', 3600], ['minute', 60]].find((u) => Math.abs(seconds) >= u[1]) ?? ['second', 1]
  return new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' }).format(Math.trunc(seconds / size), unit)
}

function decode(text) {
  const parts = text.trim().match(TOKEN)
  if (!parts) throw new Error(text.trim().split('.').length === 5 ? 'This token is encrypted (JWE), so only its receiver can read it' : 'Paste a token with three parts, such as eyJ….eyJ….abc')
  let head, body
  try {
    ;[head, body] = [read(parts[1]), read(parts[2])]
  } catch {
    throw new Error('This token is damaged. Copy it again as a whole.')
  }
  const now = Date.now() / 1000
  const times = [['iat', 'Issued'], ['nbf', 'Valid from'], ['exp', 'Expires']].filter(([k]) => Number.isFinite(body[k]))
  const state = body.exp < now ? `Expired ${relative(body.exp - now)}` : body.nbf > now ? `Valid ${relative(body.nbf - now)}` : body.exp ? `Expires ${relative(body.exp - now)}` : 'Has no expiry'
  const json = JSON.stringify(body, null, 2)
  return {
    state,
    title: body.name ?? body.email ?? body.sub ?? body.iss,
    view: {
      title: 'JSON Web Token',
      detail: `**${state}.** The signature is not checked.\n\n~~~~payload\n${json}\n~~~~\n\n~~~~header\n${JSON.stringify(head, null, 2)}\n~~~~`,
      meta: [
        { label: 'Algorithm', value: head.alg === 'none' || !parts[3] ? 'none: anyone can forge this token' : `${head.alg ?? 'unknown'}` },
        ...times.map(([k, label]) => ({ label, value: new Date(body[k] * 1000).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'long' }) })),
      ],
      copy: json,
    },
  }
}

export default {
  id: 'jwt-decode',
  title: 'JWT Decoder',
  about: 'Read the claims and expiry of a JSON Web Token. It stays in this browser.',
  icon: 'key',
  tags: ['Developer'],
  items: [
    {
      title: 'Decode JWT',
      keywords: ['json web token', 'claims', 'bearer', 'expiry', 'auth', 'inspect'],
      args: [{ name: 'token', placeholder: 'eyJ…' }],
      run: ({ args }) => decode(args.token).view,
    },
  ],
  sources: [
    {
      title: 'JWT',
      match: TOKEN,
      top: true,
      search(query) {
        const { state, title, view } = decode(query)
        return [{ id: 'jwt', title: `JSON Web Token${title ? ` of ${`${title}`.slice(0, 80)}` : ''}`, subtitle: state, icon: 'key', run: () => view }]
      },
    },
  ],
}

// The example of jwt.io, without a real secret.
export const demo = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'

const token = (body, head = { alg: 'RS256' }, sign = 'abc') => [head, body].map((x) => btoa(JSON.stringify(x)).replace(/=+$/, '')).join('.') + '.' + sign
const now = 1768478400
export const tests = [
  { query: demo, rows: 1, first: 'JSON Web Token of John Doe', shows: 'Has no expiry', then: [{ pick: 0, shows: ['HS256', 'Jan 18, 2018, 1:30:22 AM UTC', '"sub": "1234567890"', 'not checked'] }, { enter: true, copies: '{\n  "sub": "1234567890",\n  "name": "John Doe",\n  "iat": 1516239022\n}' }] },
  { query: 'Bearer ' + token({ exp: now + 7200 }), shows: 'Expires in 2 hours' },
  { item: 0, args: { token: token({ exp: now - 90000 }) }, shows: ['Expired yesterday', 'RS256'] },
  { item: 0, args: { token: token({ nbf: now + 120 }, { alg: 'none' }, '') }, shows: ['Valid in 2 minutes', 'anyone can forge'] },
  { item: 0, args: { token: 'hello' }, fails: 'three parts' },
  { item: 0, args: { token: 'eyJa.b.c.d.e' }, fails: 'encrypted' },
  { item: 0, args: { token: 'eyJhbGci.eyJhbGci.x' }, fails: 'damaged' },
  { query: 'www.example.com', rows: 0 },
]
