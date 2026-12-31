/**
 * Tries to break the web server, then measures it.
 *
 *   bun site/server/loadtest.ts <port> [pid]     the server must already be running on site/dist, with SITE_URL=https://qikbar.com
 */

import { connect, type Socket } from 'node:net'
import { readFileSync } from 'node:fs'

const port = Number(process.argv[2])
const pid = process.argv[3]
const base = `http://127.0.0.1:${port}`
let failed = 0
const check = (name: string, ok: unknown, note = '') => {
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${note && `  (${note})`}`)
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const memory = () => (pid ? Number(/VmRSS:\s+(\d+)/.exec(readFileSync(`/proc/${pid}/status`, 'utf8'))![1]) / 1024 : 0)
const alive = async () => (await fetch(base + '/healthz').then((r) => r.text(), () => '')) == 'ok'

/** Sends bytes and collects the answer until the server closes or `ms` pass. */
const raw = (bytes: string | Uint8Array, ms = 700) =>
  new Promise<string>((done) => {
    let text = ''
    const s = connect(port, '127.0.0.1', () => s.write(bytes))
    const end = () => { s.destroy(); done(text) }
    s.on('data', (d) => (text += d.toString('latin1')))
    s.on('close', end).on('error', end)
    setTimeout(end, ms)
  })
const status = (text: string) => Number(text.slice(9, 12)) || 0

// ─── Malformed and hostile requests ─────────────────────────────────────────

const host = 'Host: localhost\r\n'
const cases: [string, string | Uint8Array, (n: number, text: string) => boolean][] = [
  ['garbage bytes', crypto.getRandomValues(new Uint8Array(4096)), (n) => n == 0 || n >= 400],
  ['a TLS hello', new Uint8Array([22, 3, 1, 2, 0, 1, 0, 1, 252, 3, 3]), (n) => n == 0 || n >= 400],
  ['no Host', 'GET / HTTP/1.1\r\n\r\n', (n) => n == 400],
  ['two Hosts', `GET / HTTP/1.1\r\n${host}${host}\r\n`, (n) => n == 400],
  ['bad version', `GET / HTTP/9.9\r\n${host}\r\n`, (n) => n >= 400],
  ['unknown method', `BREW / HTTP/1.1\r\n${host}\r\n`, (n) => n == 405 || n == 501],
  ['POST with a body', `POST / HTTP/1.1\r\n${host}Content-Length: 5\r\n\r\nhello`, (n) => n == 405],
  ['GET with a huge declared body', `GET / HTTP/1.1\r\n${host}Content-Length: 99999999999\r\n\r\n`, (n) => n >= 400],
  ['length and chunked together', `GET / HTTP/1.1\r\n${host}Content-Length: 4\r\nTransfer-Encoding: chunked\r\n\r\n0\r\n\r\n`, (n) => n == 400],
  ['a 1 MB header', `GET / HTTP/1.1\r\n${host}X: ${'a'.repeat(1 << 20)}\r\n\r\n`, (n) => n == 431 || n == 0],
  ['10,000 headers', `GET / HTTP/1.1\r\n${host}${'A: b\r\n'.repeat(10000)}\r\n`, (n) => n == 431 || n == 0],
  ['a 100 KB path', `GET /${'a'.repeat(100000)} HTTP/1.1\r\n${host}\r\n`, (n) => n == 414 || n == 0],
  ['traversal', `GET /../../../../etc/passwd HTTP/1.1\r\n${host}\r\n`, (n, t) => n >= 400 && !t.includes('root:')],
  ['encoded traversal', `GET /..%2f..%2f..%2fetc%2fpasswd HTTP/1.1\r\n${host}\r\n`, (n, t) => n >= 400 && !t.includes('root:')],
  ['a broken escape', `GET /%zz HTTP/1.1\r\n${host}\r\n`, (n) => n >= 400],
  ['a NUL in the path', `GET /\0 HTTP/1.1\r\n${host}\r\n`, (n) => n == 400],
  ['a header with a bare CR', `GET / HTTP/1.1\r\n${host}X: a\rb\r\n\r\n`, (n) => n == 400],
  ['a folded header', `GET / HTTP/1.1\r\n${host}X: a\r\n b\r\n\r\n`, (n) => n == 400],
  ['a redirect to a full address', `GET http://evil.example/docs HTTP/1.1\r\nHost: www.qikbar.com\r\n\r\n`, (n, t) => n == 301 && /^Location: https:\/\/qikbar\.com\/docs\r$/m.test(t)],
  ['a refusal over HTTPS', `POST / HTTP/1.1\r\n${host}X-Forwarded-Proto: https\r\nContent-Length: 0\r\n\r\n`, (n, t) => n == 405 && /^Strict-Transport-Security/m.test(t)],
  ['two proxies in front', `GET / HTTP/1.1\r\n${host}X-Forwarded-Proto: https, http\r\n\r\n`, (n, t) => n == 200 && /^Strict-Transport-Security/m.test(t)],
  ['two different lengths', `GET / HTTP/1.1\r\n${host}Content-Length: 0\r\nContent-Length: 5\r\n\r\nhello`, (n) => n == 400],
  ['a redirect with CRLF', `GET /%0d%0aSet-Cookie:a=b HTTP/1.1\r\nHost: www.qikbar.com\r\n\r\n`, (n, t) => !/^Set-Cookie/m.test(t)],
]
for (const [name, bytes, ok] of cases) {
  const text = await raw(bytes)
  check(name, ok(status(text), text), String(status(text) || 'closed'))
}
const piped = await raw(`GET /healthz HTTP/1.1\r\n${host}\r\n`.repeat(50), 500)
check('50 requests in one packet', piped.split('HTTP/1.1 200').length == 51, `${piped.split('HTTP/1.1 200').length - 1} answers`)
let split = ''
{
  const s = connect(port, '127.0.0.1')
  s.on('data', (d) => (split += d))
  for (const c of `GET /healthz HTTP/1.1\r\n${host}\r\n`) { s.write(c); await sleep(4) }
  await sleep(50)
  s.destroy()
}
check('a request sent byte by byte', split.includes('200 OK'))
check('still alive', await alive())

// ─── Many and slow clients ──────────────────────────────────────────────────

const before = memory()
const hold = async (n: number, send: string) => {
  const open: Socket[] = []
  for (let i = 0; i < n; i++) {
    const s = connect(port, '127.0.0.1')
    s.on('error', () => {})
    s.write(send)
    s.pause()
    open.push(s)
    if (i % 200 == 199) await sleep(5)
  }
  await sleep(300)
  return open
}
const idle = await hold(2000, '')
const slow = await hold(1000, `GET / HTTP/1.1\r\n${host}X: `)
const lazy = await hold(500, `GET /og.png HTTP/1.1\r\n${host}\r\n`)
const from = performance.now()
check('answers with 3,500 slow clients connected', await alive(), `${(performance.now() - from).toFixed(1)} ms, ${(memory() - before).toFixed(0)} MB more`)
// The slow ones must be let go: a head may take 20 s at most.
const gone = new Promise<number>((done) => {
  let n = 0
  for (const s of slow) { s.resume(); s.on('close', () => ++n == slow.length && done(n)) }
  setTimeout(() => done(n), 24000)
})
check('drops requests that never finish', (await gone) == slow.length, `${await gone} of ${slow.length} within 24 s`)
for (const s of [...idle, ...slow, ...lazy]) s.destroy()
await sleep(300)
check('alive after they leave', await alive(), `${(memory() - before).toFixed(0)} MB more than before`)

// Connections that vanish in the middle of an answer.
for (let i = 0; i < 2000; i++) {
  const s = connect(port, '127.0.0.1', () => { s.write(`GET /og.png HTTP/1.1\r\n${host}\r\n`); s.resetAndDestroy() })
  s.on('error', () => {})
  if (i % 100 == 99) await sleep(2)
}
await sleep(200)
check('alive after 2,000 resets', await alive())

console.log(failed ? `\n${failed} failed` : '\nall passed')
process.exit(failed ? 1 : 0)
