import { afterEach, describe, expect, it, vi } from 'vitest'
import { mcp } from '../src/ai/index'
import type { Context } from '../src/types'

const ctx = { signal: new AbortController().signal } as Context
const obj = (properties: object) => ({ type: 'object', properties })

const TOOLS = [
  { name: 'echo', description: 'Echo', inputSchema: obj({ text: { type: 'string' } }), annotations: { readOnlyHint: true } },
  { name: 'drop', title: 'Drop it', description: 'Drop', inputSchema: obj({}) },
  { name: 'fail', inputSchema: obj({}) },
  { name: 'sql', inputSchema: obj({ where: obj({ region: { type: 'string', 'x-mcp-header': 'Region' } }) }) },
  { name: 'badnumber', inputSchema: obj({ n: { type: 'number', 'x-mcp-header': 'N' } }) },
  { name: 'badplace', inputSchema: obj({ a: { type: 'array', items: { type: 'string', 'x-mcp-header': 'A' } } }) },
  { name: 'twice', inputSchema: obj({ a: { type: 'string', 'x-mcp-header': 'A' }, b: { type: 'string', 'x-mcp-header': 'a' } }) },
]

interface Options { era: 'modern' | 'legacy' | 'cors'; sse?: boolean; page?: number }

/** A server that follows the 2026-07-28 or the 2025-11-25 protocol. */
function server({ era, sse, page = 99 }: Options) {
  const log: { method: string; headers: Record<string, string>; params: any }[] = []
  let sessions = 0
  const live = new Set<string>()
  const fetch = async (_url: string, init: RequestInit) => {
    const headers = init.headers as Record<string, string>
    const { id, method, params } = JSON.parse(init.body as string)
    log.push({ method, headers, params })
    const send = (body: object, status = 200, extra = {}) => {
      const message = { jsonrpc: '2.0', id, ...body }
      return sse && status === 200
        ? new Response(`: hi\n\ndata: ${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/progress' })}\n\ndata: ${JSON.stringify(message)}\n\n`, { headers: { 'content-type': 'text/event-stream', ...extra } })
        : Response.json(message, { status, headers: extra })
    }
    if (era === 'modern') {
      const meta = params._meta
      if (headers['mcp-method'] !== method || meta?.['io.modelcontextprotocol/protocolVersion'] !== headers['mcp-protocol-version']) return send({ error: { code: -32020, message: 'Header mismatch' } }, 400)
    } else {
      if (era === 'cors' && headers['mcp-method']) throw new TypeError('Failed to fetch')
      if (method === 'initialize') {
        live.add(`s${++sessions}`)
        return send({ result: { protocolVersion: '2025-06-18', capabilities: {} } }, 200, { 'mcp-session-id': `s${sessions}` })
      }
      if (!headers['mcp-session-id']) return new Response('Bad Request: no session', { status: 400 })
      if (!live.has(headers['mcp-session-id'])) return new Response('', { status: 404 })
      if (method === 'notifications/initialized') return new Response(null, { status: 202 })
    }
    if (method === 'tools/list') {
      const from = Number(params.cursor ?? 0)
      return send({ result: { tools: TOOLS.slice(from, from + page), nextCursor: from + page < TOOLS.length ? String(from + page) : undefined } })
    }
    const { name, arguments: args } = params
    if (name === 'fail') return send({ result: { isError: true, content: [{ type: 'text', text: 'boom' }] } })
    if (name === 'drop') return send({ error: { code: -32602, message: 'No such thing' } })
    if (name === 'echo') return send({ result: { content: [{ type: 'text', text: `echo ${args.text}` }, { type: 'image', data: '' }, { type: 'resource_link', uri: 'https://a.test', name: 'A' }] } })
    return send({ result: { content: [], structuredContent: { ok: 1 } } })
  }
  vi.stubGlobal('fetch', vi.fn(fetch))
  return { log, forget: () => live.clear() }
}

afterEach(() => vi.unstubAllGlobals())

describe('mcp', () => {
  it('speaks the stateless protocol without a handshake', async () => {
    const { log } = server({ era: 'modern', page: 3 })
    const p = mcp({ url: 'https://api.github.com/mcp', headers: async () => ({ authorization: 'Bearer t' }) })
    expect(p.name).toBe('github')
    const tools = await p.tools()
    expect(tools.map((t) => t.name)).toEqual(['echo', 'drop', 'fail', 'sql'])
    expect(log.map((l) => l.method)).toEqual(['tools/list', 'tools/list', 'tools/list'])
    expect(await tools[0]!.run({ text: 'hé' }, ctx)).toBe('echo hé\n\n[image]\n\n[A](https://a.test)')
    expect(log.at(-1)!.headers).toMatchObject({ authorization: 'Bearer t', 'mcp-protocol-version': '2026-07-28', 'mcp-method': 'tools/call', 'mcp-name': 'echo' })
  })

  it('repeats marked arguments as headers, encoded when needed', async () => {
    const { log } = server({ era: 'modern' })
    const sql = (await mcp({ url: '/mcp', name: 'db' }).tools()).find((t) => t.name === 'sql')!
    expect(await sql.run({ where: { region: 'eu west' } }, ctx)).toBe('{"ok":1}')
    expect(log.at(-1)!.headers['mcp-param-Region']).toBe('eu west')
    for (const region of ['Zürich', ' x', 'a\nb', '=?base64?eA==?=']) {
      await sql.run({ where: { region } }, ctx)
      const sent = /^=\?base64\?(.*)\?=$/.exec(log.at(-1)!.headers['mcp-param-Region']!)![1]!
      expect(Buffer.from(sent, 'base64').toString()).toBe(region)
    }
    await sql.run({}, ctx)
    expect(log.at(-1)!.headers).not.toHaveProperty('mcp-param-Region')
  })

  it('asks before tools that are not read-only, unless told otherwise', async () => {
    server({ era: 'modern' })
    const [echo, drop] = await mcp({ url: '/mcp', name: 'srv' }).tools()
    expect(echo!.confirm).toBe(false)
    expect((drop!.confirm as any)({})).toBe('Allow “Drop it” (srv)?')
    const never = await mcp({ url: '/mcp', confirm: false, only: ['drop'] }).tools()
    expect(never.map((t) => [t.name, t.confirm])).toEqual([['drop', false]])
  })

  it('throws what the tool or the server reports', async () => {
    server({ era: 'modern', sse: true })
    const [echo, drop, fail] = await mcp({ url: '/mcp' }).tools()
    expect(await echo!.run({ text: 'x' }, ctx)).toContain('echo x')
    await expect(drop!.run({}, ctx)).rejects.toThrow('No such thing')
    await expect(fail!.run({}, ctx)).rejects.toThrow('boom')
  })

  it.each(['legacy', 'cors'] as const)('falls back to the handshake (%s) and renews a lost session', async (era) => {
    const { log, forget } = server({ era, sse: true })
    const [echo] = await mcp({ url: '/mcp' }).tools()
    expect(log.map((l) => l.method)).toEqual(['tools/list', 'initialize', 'notifications/initialized', 'tools/list'])
    expect(log[1]!.headers).not.toHaveProperty('mcp-protocol-version')
    expect(log[3]!.headers).toMatchObject({ 'mcp-session-id': 's1', 'mcp-protocol-version': '2025-06-18' })
    expect(log[3]!.headers).not.toHaveProperty('mcp-method')
    expect(log[3]!.params).toEqual({})
    forget()
    expect(await echo!.run({ text: 'again' }, ctx)).toContain('echo again')
    expect(log.at(-1)!.headers['mcp-session-id']).toBe('s2')
  })

  it('gives up on a list without end', async () => {
    const fetch = vi.fn(async (_: string, init: RequestInit) => Response.json({ jsonrpc: '2.0', id: JSON.parse(init.body as string).id, result: { tools: [], nextCursor: 'more' } }))
    vi.stubGlobal('fetch', fetch)
    expect(await mcp({ url: 'https://a.test' }).tools()).toEqual([])
    expect(fetch).toHaveBeenCalledTimes(50)
  })

  it('caches the list, but not a failure', async () => {
    vi.stubGlobal('fetch', async () => new Response('', { status: 503 }))
    const p = mcp({ url: '/mcp', name: 'srv' })
    await expect(p.tools()).rejects.toThrow('srv answered 503')
    const { log } = server({ era: 'modern' })
    await p.tools()
    await p.tools()
    expect(log).toHaveLength(1)
  })
})
