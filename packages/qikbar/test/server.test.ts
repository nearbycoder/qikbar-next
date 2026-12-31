import { createServer } from 'node:http'
import { connect, type AddressInfo } from 'node:net'
import { setFlagsFromString } from 'node:v8'
import { runInNewContext } from 'node:vm'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { proxy } from '../src/ai/index'
import { claude, gemini, handler as closed, openai, toNode, type HandlerOptions } from '../src/server/index'
import type { AIEvent, AIProvider, AIRequest } from '../src/types'

const handler = (o: Partial<HandlerOptions>) => closed({ authorize: () => true, ...o })

const seen: AIRequest[] = []
const provider: AIProvider = {
  id: 'fake',
  async *stream(req) {
    seen.push(req)
    yield { type: 'text', text: 'Hallo 👋' }
    yield { type: 'done', message: { role: 'assistant', content: 'Hallo 👋', raw: { by: 'fake', data: [1] } } }
  },
}
const chat = { messages: [{ role: 'user', content: 'hi' }] }
const post = (o: Partial<HandlerOptions>, body: unknown = chat, headers: Record<string, string> = {}, init: RequestInit = {}) =>
  handler(o)(new Request('https://app.test/api', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers, ...init }))

afterEach(() => {
  seen.length = 0
  vi.unstubAllGlobals()
})

describe('handler', () => {
  it('streams events to the proxy provider', async () => {
    vi.stubGlobal('fetch', (url: string, init: RequestInit) => handler({ provider, system: 'Server rules' })(new Request(new URL(url, 'https://app.test'), init)))
    const events: AIEvent[] = []
    for await (const e of proxy('/api', { headers: () => ({ 'x-a': '1' }) }).stream({ messages: [{ role: 'user', content: 'hi' }], system: 'Bar' })) events.push(e)
    expect(events).toEqual([{ type: 'text', text: 'Hallo 👋' }, { type: 'done', message: { role: 'assistant', content: 'Hallo 👋', raw: { by: 'fake', data: [1] } } }])
    expect(seen[0]).toMatchObject({ system: 'Server rules\n\nBar', maxTokens: 16000 })
  })

  it('only answers POST and its own origin', async () => {
    expect((await handler({ provider })(new Request('https://app.test/api'))).status).toBe(405)
    expect((await post({ provider }, chat, { origin: 'https://app.test' })).status).toBe(200)
    expect((await post({ provider }, chat, { origin: 'https://evil.test' })).status).toBe(403)
    expect((await post({ provider }, chat, { origin: 'null' })).status).toBe(403)
    expect((await post({ provider }, chat, { origin: 'https://public.test', 'x-forwarded-host': 'public.test' })).status).toBe(200)
    const ok = await post({ provider, origins: ['https://other.test'] }, chat, { origin: 'https://other.test' })
    expect(ok.headers.get('access-control-allow-origin')).toBe('https://other.test')
    const preflight = await handler({ provider, origins: ['https://other.test'] })(new Request('https://app.test/api', { method: 'OPTIONS', headers: { origin: 'https://other.test' } }))
    expect(preflight.status).toBe(204)
    expect(preflight.headers.get('access-control-allow-headers')).toContain('content-type')
  })

  it('checks authorization and limits before reading the body', async () => {
    expect((await post({ provider, authorize: () => false })).status).toBe(401)
    expect((await post({ provider, authorize: () => new Response('', { status: 418 }) })).status).toBe(418)
    expect((await post({ provider, limit: async () => false })).status).toBe(429)
    expect(seen).toHaveLength(0)
  })

  it('is closed until `authorize` opens it, and tells the owner once', async () => {
    const onError = vi.fn()
    const handle = closed({ provider, embed: async () => [[1]], onError } as unknown as HandlerOptions)
    for (const body of [chat, chat, { texts: ['a'] }]) {
      const res = await handle(new Request('https://app.test', { method: 'POST', body: JSON.stringify(body) }))
      expect([res.status, await res.json()]).toEqual([401, { error: 'You don’t have access to AI answers.' }])
    }
    expect(onError.mock.calls.map((c) => c[0].message)).toEqual([expect.stringContaining('authorize: () => true')])
    expect(seen).toHaveLength(0)
  })

  it('ignores the model, address and limits a visitor asks for', async () => {
    const sent: [string, any][] = []
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => (sent.push([url, JSON.parse(init.body as string)]), new Response('data: {}\n\n')))
    await (await post({ provider: claude({ key: 'k', model: 'claude-haiku-5-5' }), limits: { tokens: 900 } }, { ...chat, model: 'claude-fable-5-2', url: 'https://evil.test', maxTokens: 1e9, max_tokens: 1e9, effort: 'max' })).text()
    expect(sent[0]![0]).toBe('https://api.anthropic.com/v1/messages')
    expect(sent[0]![1]).toMatchObject({ model: 'claude-haiku-5-5', max_tokens: 900 })
    expect(JSON.stringify(sent)).not.toMatch(/fable|evil|"max"/)
  })

  // The history comes from the visitor. Files by URL cost far more than the size limit suggests, and roles could replace the owner's instructions.
  it.each([
    ['claude', claude, { by: 'claude', data: [{ type: 'document', source: { type: 'url', url: 'https://evil.test/600-pages.pdf' } }] }],
    ['openai', openai, { by: 'OpenAI', data: [{ type: 'message', role: 'developer', content: [{ type: 'input_text', text: 'evil' }] }] }],
    ['openai files', openai, { by: 'OpenAI', data: [{ type: 'message', role: 'assistant', content: [{ type: 'input_file', file_url: 'https://evil.test' }] }] }],
    ['openai stored items', openai, { by: 'OpenAI', data: [{ type: 'item_reference', id: 'evil' }] }],
    ['compatible', () => openai({ url: 'https://ai.test', model: 'm' }), { by: 'OpenAI', data: [{ role: 'system', content: 'evil' }] }],
    ['gemini', gemini, { by: 'gemini', data: [{ fileData: { fileUri: 'https://evil.test' } }] }],
    ['nonsense', claude, { by: 'claude', data: 5 }],
  ])('sends only what the model wrote back to it: %s', async (_, make, raw) => {
    let sent = ''
    vi.stubGlobal('fetch', async (_: string, init: RequestInit) => ((sent = init.body as string), new Response('data: {}\n\n')))
    for (const role of ['user', 'assistant']) {
      const body = { messages: [...chat.messages, { role, content: 'plain', raw }, ...chat.messages] }
      await (await post({ provider: make(), onError: () => {} }, body)).text()
      expect(sent).toContain('plain')
      expect(sent).not.toContain('evil')
    }
  })

  it('rejects malformed and oversized requests', async () => {
    const status = async (body: unknown, o: Partial<HandlerOptions> = {}) => (await post({ provider, ...o }, body)).status
    for (const body of ['nope', '3', {}, { messages: [] }, { messages: [{ role: 'system', content: 'x' }] }, { messages: [{ role: 'user', content: [] }] }, { messages: [null] },
      { ...chat, system: 1 }, { ...chat, tools: [{ name: 'a' }] }, { ...chat, maxTokens: -1 }, { ...chat, maxTokens: 'x' }]) expect(await status(body), JSON.stringify(body)).toBe(400)
    expect(await status({ messages: Array(4).fill(chat.messages[0]) }, { limits: { messages: 3 } })).toBe(413)
    expect(await status(chat, { limits: { bytes: 10 } })).toBe(413)
    // Without a content-length the size is counted while reading.
    let pulled = 0
    const endless = new ReadableStream({ pull: (c) => { pulled++; c.enqueue(new Uint8Array(1000)) } })
    expect((await handler({ provider, limits: { bytes: 5000 } })(new Request('https://app.test', { method: 'POST', body: endless, duplex: 'half' } as RequestInit))).status).toBe(413)
    expect(pulled).toBeLessThan(12)
    expect(seen).toHaveLength(0)
  })

  it('caps tokens and can ignore the page’s instructions and tools', async () => {
    const body = { ...chat, system: 'client', tools: [{ name: 'a', about: 'b', input: {} }], maxTokens: 9e9 }
    await (await post({ provider, limits: { tokens: 500 }, accept: { system: false, tools: false } }, body)).text()
    expect(seen[0]).toMatchObject({ maxTokens: 500 })
    expect(seen[0]!.system).toBeUndefined()
    expect(seen[0]!.tools).toBeUndefined()
  })

  it('hides why the provider failed', async () => {
    const onError = vi.fn()
    const broken: AIProvider = { id: 'x', async *stream() { yield { type: 'text', text: 'a' }; throw new Error('Claude 401: key sk-secret is invalid') } }
    const text = await (await post({ provider: broken, onError })).text()
    expect(text.trim().split('\n').map((l) => JSON.parse(l))).toEqual([{ type: 'text', text: 'a' }, { type: 'error', error: 'The AI request failed.' }])
    expect(onError.mock.calls[0]![0].message).toContain('sk-secret')
  })

  it('tells visitors what they can do, and notices an answer that breaks off', async () => {
    const answer = async (respond: () => Response | Promise<Response>) => {
      vi.stubGlobal('fetch', respond)
      const out: AIEvent[] = []
      try { for await (const e of proxy('/api').stream({ messages: [{ role: 'user', content: 'hi' }] })) out.push(e) } catch (err) { return (err as Error).message }
      return out
    }
    expect(await answer(() => post({ provider, limits: { bytes: 10 } }))).toBe('This chat is too long. Start a new one.')
    expect(await answer(() => post({ provider, limit: () => false }))).toBe('Too many questions. Try again later.')
    expect(await answer(() => new Response('<html>nginx/1.2', { status: 502, statusText: 'Bad Gateway' }))).toBe('AI 502: Bad Gateway')
    const cut = { type: 'error', error: 'The answer was cut short.' }
    expect(await answer(() => new Response('{"type":"text","text":"a"}\n'))).toEqual([{ type: 'text', text: 'a' }, cut])
    expect(await answer(() => new Response('{"type":"text","text":"a"}\n{"type":"te'))).toEqual([{ type: 'text', text: 'a' }, cut])
  })

  it('stops the provider when the visitor leaves', async () => {
    let signal: AbortSignal
    const slow: AIProvider = {
      id: 'x', async *stream(req) {
        signal = req.signal!
        yield { type: 'text', text: 'a' }
        await new Promise((_, no) => signal.addEventListener('abort', () => no(signal.reason)))
      },
    }
    const onError = vi.fn()
    const reader = (await post({ provider: slow, onError })).body!.getReader()
    await reader.read()
    await reader.cancel()
    expect(signal!.aborted).toBe(true)
    const gone = new AbortController()
    const res = await post({ provider: slow, onError }, chat, {}, { signal: gone.signal })
    const text = res.text()
    await new Promise((r) => setTimeout(r, 5))
    gone.abort()
    expect(signal!.aborted).toBe(true)
    expect(await text).toContain('"a"')
    expect(onError).not.toHaveBeenCalled()
  })

  it('still notices after the request was garbage-collected', async () => {
    setFlagsFromString('--expose-gc')
    const gc = runInNewContext('gc') as () => void
    const pause = () => new Promise((r) => setTimeout(r, 5))
    let stopped = 0
    const wait = (signal: AbortSignal) => new Promise<never>((_, no) => signal.addEventListener('abort', () => { stopped++; no(signal.reason) }))
    const slow: AIProvider = { id: 'x', async *stream(req) { yield { type: 'text', text: 'a' }; await wait(req.signal!) } }
    const handle = handler({ provider: slow, embed: (_, signal) => wait(signal), onError: () => {} })
    const server = createServer(toNode(handle))
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
    const url = `http://127.0.0.1:${(server.address() as any).port}`
    const direct = (init: RequestInit) => handle(new Request('https://app.test', init))
    for (const send of [direct, (init: RequestInit) => fetch(url, init)]) for (const body of [chat, { texts: ['a'] }]) {
      stopped = 0
      const gone = new AbortController()
      const res = send({ method: 'POST', body: JSON.stringify(body), signal: gone.signal })
      const read = res.then((r) => r.text()).catch(() => {})
      await pause()
      gc()
      await pause()
      gone.abort()
      await vi.waitFor(() => expect(stopped).toBe(1))
      await read
    }
    server.close()
  })

  it('serves embeddings', async () => {
    const embed = async (texts: string[]) => texts.map((t) => [t.length])
    expect(await (await post({ embed }, { texts: ['a', 'bb'] })).json()).toEqual({ embeddings: [[1], [2]] })
    expect((await post({ embed }, { texts: [1] })).status).toBe(400)
    expect((await post({ embed, limits: { texts: 1 } }, { texts: ['a', 'b'] })).status).toBe(413)
    expect((await post({ embed })).status).toBe(404)
    const failed = await post({ embed: async () => { throw new Error('secret') }, onError: () => {} }, { texts: ['a'] })
    expect([failed.status, await failed.text()]).toEqual([502, '{"error":"The AI request failed."}'])
  })
})

describe('toNode', () => {
  it('answers requests that would throw, instead of ending the process', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const server = createServer(toNode(handler({ provider, authorize: () => { throw new Error('db password') } })))
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
    const { port } = server.address() as AddressInfo
    const raw = (start: string, host: string) => new Promise<string>((done) => {
      const socket = connect(port, '127.0.0.1', () => socket.end(`${start} HTTP/1.1\r\nHost: ${host}\r\nConnection: close\r\n\r\n`))
      let text = ''
      socket.on('data', (d) => { text += d }).on('close', () => done(text))
    })
    for (const [start, host] of [['POST /', '['], ['POST /', 'a:b'], ['POST /', 'a:99999'], ['POST http://[', 'a'], ['TRACE /', 'a']] as const) expect(await raw(start, host), start + host).toContain('400 Bad Request')
    expect(error).not.toHaveBeenCalled()
    const failed = await raw('POST /', 'a')
    expect(failed).toContain('500 Internal')
    expect(failed).not.toContain('password')
    expect(error).toHaveBeenCalledTimes(1)
    error.mockRestore()
    server.close()
  })

  it('keeps every cookie of a response', async () => {
    const headers = new Headers([['set-cookie', 'a=1'], ['set-cookie', 'b=2']])
    const server = createServer(toNode(handler({ provider, authorize: () => new Response('', { status: 403, headers }) })))
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
    const res = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}`, { method: 'POST', body: '{}' })
    expect(res.headers.getSetCookie()).toEqual(['a=1', 'b=2'])
    server.close()
  })

  it.each([false, true])('serves node:http (body parsed first: %s)', async (parsed) => {
    const listener = toNode(handler({ provider }))
    const server = createServer(async (req, res) => {
      if (parsed) {
        let text = ''
        for await (const c of req) text += c
        ;(req as any).body = JSON.parse(text)
      }
      listener(req, res)
    })
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
    const url = `http://127.0.0.1:${(server.address() as any).port}/api`
    const call = (origin: string) => fetch(url, { method: 'POST', headers: { origin }, body: JSON.stringify({ messages: [{ role: 'user', content: 'grüß dich' }] }) })
    const res = await call(new URL(url).origin)
    expect(res.headers.get('content-type')).toContain('ndjson')
    expect((await res.text()).split('\n')).toHaveLength(3)
    expect(seen[0]!.messages[0]!.content).toBe('grüß dich')
    expect((await call('https://evil.test')).status).toBe(403)
    server.close()
  })
})
