// Method|what for|safe, idempotent, cacheable, has a body|usual answers
const METHODS = `GET|Read something|yyyn|200, 304, 404
POST|Create something, or start an action|nnoy|201 with Location, 200, 202
PUT|Replace something completely, or create it at a known address|nyny|200, 201, 204
PATCH|Change part of something|nnoy|200, 204
DELETE|Remove something|nynn|204, 200, 202
HEAD|Read only the headers, as for GET|yyyn|200, 404
OPTIONS|Ask what is allowed; browsers do it before some cross-origin requests|yynn|204, 200
QUERY|Read with a question in the body, for searches too long for an address (RFC 10008, 2026)|yyyy|200
CONNECT|Open a tunnel through a proxy, for HTTPS|nnnn|200
TRACE|Get the request back as it arrived; mostly switched off|yynn|200`
const ANSWER = { y: 'yes', n: 'no', o: 'only if the answer says so' }

export default {
  id: 'http-methods',
  title: 'HTTP Methods',
  about: 'Which HTTP methods are safe, idempotent and cacheable, and when to use each.',
  icon: 'send',
  tags: ['Developer'],
  items: [
    {
      title: 'HTTP Methods',
      keywords: ['verbs', 'get', 'post', 'put', 'patch', 'delete', 'rest', 'api', 'idempotent', 'safe'],
      run: () => ({
        title: 'HTTP Methods',
        placeholder: 'Method, use or property',
        empty: 'No such method',
        split: true,
        list: METHODS.split('\n').map((line) => {
          const [title, use, facts, answers] = line.split('|')
          const [safe, same, cache, body] = [...facts].map((f) => ANSWER[f])
          return {
            title,
            hint: [safe === 'yes' && 'safe', same === 'yes' && 'idempotent'].filter(Boolean).join(', '),
            copy: title,
            detail: `${use}.\n\n- **Safe** (changes nothing): ${safe}\n- **Idempotent** (repeating it does no harm): ${same}\n- **Cacheable**: ${cache}\n- **Request body**: ${body}\n- **Usual answers**: ${answers}`,
          }
        }),
      }),
    },
  ],
}

export const demo = 'http methods'
export const tests = [
  { item: 0, rows: 10, shows: ['Read something.', 'safe, idempotent'] },
  { item: 0, select: 'PUT', shows: ['Replace something completely', '**Safe** (changes nothing): no', 'does no harm): yes'], then: { enter: true, copies: 'PUT' } },
  { item: 0, select: 'PATCH', shows: 'does no harm): no' },
  { item: 0, type: 'subscribe', rows: 0, shows: 'No such method' },
]
