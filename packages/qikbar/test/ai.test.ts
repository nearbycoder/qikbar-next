import { afterEach, describe, expect, it, vi } from 'vitest'
import { byok, chrome, chromeReady, claude, gemini, geminiEmbeddings, openai, openaiEmbeddings, proxyEmbeddings } from '../src/ai/index'
import type { AIEvent, AIProvider, Message } from '../src/types'

const bytes = (s: string) => new TextEncoder().encode(s)

/** An event stream, cut into chunks of `size` bytes so that characters and lines are split. */
function sse(events: unknown[], size = 7) {
  const data = bytes(events.map((e) => `event: x\r\ndata: ${typeof e === 'string' ? e : JSON.stringify(e)}\r\n\r\n`).join(''))
  let at = 0
  return new Response(new ReadableStream({
    pull(c) {
      if (at >= data.length) return c.close()
      c.enqueue(data.slice(at, (at += size)))
    },
  }))
}

const calls: { url: string; headers: Record<string, string>; body: any; init: RequestInit }[] = []

function reply(...responses: (() => Response)[]) {
  calls.length = 0
  let n = 0
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    calls.push({ url, headers: init.headers as any, body: JSON.parse(init.body as string), init })
    return responses[Math.min(n++, responses.length - 1)]!()
  })
}

const user: Message = { role: 'user', content: 'hi' }
const tools = [{ name: 'run', about: 'Run it', input: { type: 'object', properties: { id: { type: 'string' } } } }]

async function all(p: AIProvider, messages = [user], more = {}) {
  const out: AIEvent[] = []
  for await (const e of p.stream({ messages, tools, system: 'sys', ...more })) out.push(e)
  return out
}

const textOf = (events: AIEvent[]) => events.map((e) => (e.type === 'text' ? e.text : '')).join('')
const callsOf = (events: AIEvent[]) => events.flatMap((e) => (e.type === 'call' ? [e.call] : []))
const errorsOf = (events: AIEvent[]) => events.flatMap((e) => (e.type === 'error' ? [e.error] : []))
const doneOf = (events: AIEvent[]) => {
  const last = events.at(-1)!
  if (last.type !== 'done') throw new Error('no done event')
  return last.message
}

afterEach(() => vi.unstubAllGlobals())

const block = (index: number, content_block: object, ...deltas: object[]) => [
  { type: 'content_block_start', index, content_block },
  ...deltas.map((delta) => ({ type: 'content_block_delta', index, delta })),
  { type: 'content_block_stop', index },
]
const stopped = (stop_reason: string) => ({ type: 'message_delta', delta: { stop_reason } })

describe('claude', () => {
  const turn = () => sse([
    { type: 'message_start', message: {} },
    ...block(0, { type: 'thinking', thinking: '', signature: '' }, { type: 'signature_delta', signature: 'sig' }),
    ...block(1, { type: 'text', text: '' }, { type: 'text_delta', text: 'Öffne ' }, { type: 'text_delta', text: '日本 🎌' }),
    ...block(2, { type: 'tool_use', id: 'a', name: 'run', input: {} }, { type: 'input_json_delta', partial_json: '{"id":' }, { type: 'input_json_delta', partial_json: '"1"}' }),
    ...block(3, { type: 'tool_use', id: 'b', name: 'run', input: {} }, { type: 'input_json_delta', partial_json: '{"id' }),
    ...block(4, { type: 'tool_use', id: 'c', name: 'run', input: {} }),
    { type: 'ping' },
    stopped('tool_use'),
    { type: 'message_stop' },
  ])

  it('sends a current request', async () => {
    reply(turn)
    await all(claude({ key: 'k' }))
    const { url, headers, body } = calls[0]!
    expect(url).toBe('https://api.anthropic.com/v1/messages')
    expect(headers).toMatchObject({
      'x-api-key': 'k', 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true', 'anthropic-beta': 'server-side-fallback-2026-07-01',
    })
    expect(body).toEqual({
      model: 'claude-opus-5-6', max_tokens: 16000, stream: true, system: 'sys', messages: [{ role: 'user', content: [{ type: 'text', text: 'hi' }] }],
      tools: [{ name: 'run', description: 'Run it', input_schema: tools[0]!.input, eager_input_streaming: true }],
      output_config: { effort: 'low' }, cache_control: { type: 'ephemeral' }, fallbacks: 'default',
    })
  })

  it('leaves out what other models and gateways reject', async () => {
    reply(turn)
    await all(claude({ model: 'claude-haiku-5-5' }))
    expect(calls[0]!.body).not.toHaveProperty('fallbacks')
    expect(calls[0]!.body).not.toHaveProperty('output_config')
    await all(claude({ url: 'https://gw.test' }))
    expect(calls[1]!.url).toBe('https://gw.test/v1/messages')
    expect(calls[1]!.body).not.toHaveProperty('fallbacks')
    expect(calls[1]!.headers).not.toHaveProperty('x-api-key')
  })

  it('streams text split inside characters, several calls, and reports bad arguments', async () => {
    reply(turn)
    const events = await all(claude())
    expect(textOf(events)).toBe('Öffne 日本 🎌')
    const [a, b, c] = callsOf(events)
    expect(a).toEqual({ id: 'a', name: 'run', input: { id: '1' } })
    expect(b).toMatchObject({ id: 'b', input: {}, error: expect.stringContaining('{"id') })
    expect(c).toEqual({ id: 'c', name: 'run', input: {} })
  })

  it('replays its own blocks exactly and groups tool results', async () => {
    reply(turn)
    const message = doneOf(await all(claude()))
    await all(claude(), [user, message, { role: 'tool', callId: 'a', content: '1' }, { role: 'tool', callId: 'b', content: 'bad', isError: true }, { role: 'tool', callId: 'c', content: '3' }])
    const sent = calls[1]!.body.messages
    expect(sent.map((m: any) => m.role)).toEqual(['user', 'assistant', 'user'])
    expect(sent[1].content[0]).toEqual({ type: 'thinking', thinking: '', signature: 'sig' })
    expect(sent[1].content[2]).toEqual({ type: 'tool_use', id: 'a', name: 'run', input: { id: '1' } })
    expect(sent[2].content).toEqual([
      { type: 'tool_result', tool_use_id: 'a', content: '1' }, { type: 'tool_result', tool_use_id: 'b', content: 'bad', is_error: true }, { type: 'tool_result', tool_use_id: 'c', content: '3' },
    ])
  })

  it('ignores another provider’s payload', async () => {
    reply(turn)
    await all(claude(), [user, { role: 'assistant', content: 'yo', calls: [{ id: 'z', name: 'run', input: {} }], raw: { by: 'gemini', data: [{ text: 'x' }] } }])
    expect(calls[0]!.body.messages[1].content).toEqual([{ type: 'text', text: 'yo' }, { type: 'tool_use', id: 'z', name: 'run', input: {} }])
  })

  it('never runs tools of a turn that was cut, dropped or declined', async () => {
    const start = [...block(0, { type: 'text', text: '' }, { type: 'text_delta', text: 'So' }), ...block(1, { type: 'tool_use', id: 'a', name: 'run', input: {} })]
    for (const [end, error, content] of [[[stopped('max_tokens')], /cut short/, 'So'], [[], /cut short/, 'So'], [[stopped('refusal')], /declined/, '']] as const) {
      reply(() => sse([...start, ...end]))
      const events = await all(claude())
      expect(callsOf(events)).toEqual([])
      expect(errorsOf(events)[0]).toMatch(error)
      expect(doneOf(events)).toEqual({ role: 'assistant', content })
    }
  })

  it('drops what a declined model was about to do when another one takes over', async () => {
    reply(() => sse([
      ...block(0, { type: 'thinking', thinking: '', signature: 'a' }), ...block(1, { type: 'text', text: '' }, { type: 'text_delta', text: 'Well' }),
      ...block(2, { type: 'tool_use', id: '1', name: 'run', input: {} }, { type: 'input_json_delta', partial_json: '{"id":"dele' }),
      ...block(3, { type: 'fallback', from: { model: 'a' }, to: { model: 'b' } }),
      ...block(4, { type: 'tool_use', id: '2', name: 'run', input: {} }, { type: 'input_json_delta', partial_json: '{"id":"x"}' }), stopped('tool_use'),
    ]))
    const events = await all(claude())
    expect(callsOf(events)).toEqual([{ id: '2', name: 'run', input: { id: 'x' } }])
    expect((doneOf(events).raw as any).data.map((b: any) => b.type)).toEqual(['text', 'fallback', 'tool_use'])
  })

  it('surfaces error bodies and mid-stream errors', async () => {
    reply(() => Response.json({ error: { message: 'bad key' } }, { status: 401 }))
    await expect(all(claude())).rejects.toThrow('Claude 401: bad key')
    reply(() => new Response('<html>', { status: 502, statusText: 'Bad Gateway' }))
    await expect(all(claude())).rejects.toThrow(/^Claude 502: Bad Gateway$/)
    reply(() => sse([{ type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } }]))
    await expect(all(claude())).rejects.toThrow('Claude: Overloaded')
  })

  it('passes the abort signal and cancels the body when the reader leaves', async () => {
    const cancel = vi.fn()
    reply(() => new Response(new ReadableStream({
      start: (c) => c.enqueue(bytes(block(0, { type: 'text', text: '' }, { type: 'text_delta', text: 'a' }).map((e) => `data: ${JSON.stringify(e)}\n\n`).join(''))), cancel,
    })))
    const { signal } = new AbortController()
    for await (const _ of claude().stream({ messages: [user], signal })) break
    expect(calls[0]!.init.signal).toBe(signal)
    await vi.waitFor(() => expect(cancel).toHaveBeenCalled())
  })
})

describe('openai', () => {
  const items = [
    { type: 'reasoning', id: 'rs', encrypted_content: 'x' },
    { type: 'function_call', id: 'fc', call_id: 'c1', name: 'run', arguments: '{"id":"1"}' },
    { type: 'function_call', id: 'fd', call_id: 'c2', name: 'run', arguments: '[1]' },
  ]
  const turn = () => sse([
    { type: 'response.created' }, { type: 'response.output_text.delta', delta: 'He' }, { type: 'response.output_text.delta', delta: 'y' },
    ...items.map((item) => ({ type: 'response.output_item.done', item })), { type: 'response.completed', response: {} },
  ])

  it('uses the Responses API without storing anything', async () => {
    reply(turn)
    const events = await all(openai({ key: 'k' }))
    expect(calls[0]!.url).toBe('https://api.openai.com/v1/responses')
    expect(calls[0]!.headers.authorization).toBe('Bearer k')
    expect(calls[0]!.body).toMatchObject({
      model: 'gpt-6-luna', stream: true, store: false, instructions: 'sys', reasoning: { effort: 'low' }, input: [{ role: 'user', content: 'hi' }],
      tools: [{ type: 'function', name: 'run', description: 'Run it', parameters: tools[0]!.input, strict: false }],
    })
    expect(textOf(events)).toBe('Hey')
    expect(callsOf(events)[0]).toEqual({ id: 'c1', name: 'run', input: { id: '1' } })
    expect(callsOf(events)[1]).toMatchObject({ id: 'c2', error: expect.any(String) })
    await all(openai(), [user, doneOf(events), { role: 'tool', callId: 'c1', content: 'ok' }])
    expect(calls[1]!.body.input).toEqual([{ role: 'user', content: 'hi' }, ...items, { type: 'function_call_output', call_id: 'c1', output: 'ok' }])
  })

  it('reports failures and unfinished answers', async () => {
    reply(() => sse([{ type: 'response.failed', response: { error: { message: 'boom' } } }]))
    await expect(all(openai())).rejects.toThrow('OpenAI: boom')
    reply(() => sse([{ type: 'response.incomplete', response: { incomplete_details: { reason: 'content_filter' } } }]))
    expect(errorsOf(await all(openai()))[0]).toMatch(/declined/)
    reply(() => sse([{ type: 'response.output_text.delta', delta: 'a' }]))
    expect(errorsOf(await all(openai()))[0]).toMatch(/cut short/)
  })

  it('speaks Chat Completions to compatible servers and returns their extra fields', async () => {
    const delta = (d: object, finish_reason?: string) => ({ choices: [{ delta: d, finish_reason }] })
    const turn = () => sse([
      delta({ role: 'assistant', content: null, reasoning_content: 'hm' }), delta({ content: 'Hi' }),
      delta({ tool_calls: [{ index: 0, id: 'c1', extra_content: { google: 1 }, function: { name: 'run', arguments: '{"id' } }] }),
      delta({ tool_calls: [{ index: 1, id: 'c2', function: { name: 'run', arguments: 'nope' } }] }),
      delta({ tool_calls: [{ index: 0, function: { arguments: '":"1"}' } }] }), delta({}, 'tool_calls'), { choices: [], usage: {} }, '[DONE]',
    ])
    reply(turn)
    const local = openai({ url: 'http://localhost:11434/v1', model: 'llama' })
    const events = await all(local)
    expect(calls[0]!.url).toBe('http://localhost:11434/v1/chat/completions')
    expect(calls[0]!.body).toEqual({
      model: 'llama', stream: true, messages: [{ role: 'system', content: 'sys' }, { role: 'user', content: 'hi' }],
      tools: [{ type: 'function', function: { name: 'run', description: 'Run it', parameters: tools[0]!.input } }],
    })
    expect(callsOf(events)).toMatchObject([{ id: 'c1', input: { id: '1' } }, { id: 'c2', error: expect.any(String) }])
    await all(local, [user, doneOf(events), { role: 'tool', callId: 'c1', content: 'ok' }])
    expect(calls[1]!.body.messages.slice(2)).toEqual([
      {
        role: 'assistant', content: 'Hi', reasoning_content: 'hm', tool_calls: [
          { id: 'c1', type: 'function', extra_content: { google: 1 }, function: { name: 'run', arguments: '{"id":"1"}' } },
          { id: 'c2', type: 'function', function: { name: 'run', arguments: '{}' } },
        ],
      },
      { role: 'tool', tool_call_id: 'c1', content: 'ok' },
    ])
    await all(openai({ url: 'http://x.test', model: 'm', tools: false }))
    expect(calls[2]!.body).not.toHaveProperty('tools')
  })
})

describe('gemini', () => {
  it('keeps thought signatures and matches results to calls', async () => {
    const parts = [{ text: 'plan', thought: true }, { text: 'Sure' }, { functionCall: { id: 'f1', name: 'run', args: { id: '1' } }, thoughtSignature: 'sig' }]
    reply(() => sse([
      { candidates: [{ content: { parts: parts.slice(0, 2) } }] }, { candidates: [{ content: { parts: parts.slice(2) }, finishReason: 'STOP' }] },
    ]))
    const events = await all(gemini({ key: 'k' }))
    expect(calls[0]!.url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-helium:streamGenerateContent?alt=sse')
    expect(calls[0]!.headers['x-goog-api-key']).toBe('k')
    expect(calls[0]!.body).toEqual({
      contents: [{ role: 'user', parts: [{ text: 'hi' }] }], systemInstruction: { parts: [{ text: 'sys' }] },
      tools: [{ functionDeclarations: [{ name: 'run', description: 'Run it', parametersJsonSchema: tools[0]!.input }] }],
      generationConfig: { thinkingConfig: { thinkingLevel: 'low' } },
    })
    expect(textOf(events)).toBe('Sure')
    expect(callsOf(events)).toEqual([{ id: 'f1', name: 'run', input: { id: '1' } }])
    await all(gemini(), [user, doneOf(events), { role: 'tool', callId: 'f1', content: 'ok' }])
    expect(calls[1]!.body.contents.slice(1)).toEqual([
      { role: 'model', parts }, { role: 'user', parts: [{ functionResponse: { id: 'f1', name: 'run', response: { result: 'ok' } } }] },
    ])
  })

  it('reports blocked answers', async () => {
    reply(() => sse([{ promptFeedback: { blockReason: 'SAFETY' } }]))
    expect(errorsOf(await all(gemini()))[0]).toMatch(/declined/)
  })
})

describe('chrome', () => {
  it('streams from the on-device model and frees it', async () => {
    expect(await chromeReady()).toBe(false)
    const destroy = vi.fn()
    const create = vi.fn(async (_options: unknown) => ({
      destroy, promptStreaming: () => new ReadableStream({ start(c) { c.enqueue('a'); c.enqueue('b'); c.close() } }),
    }))
    vi.stubGlobal('LanguageModel', { create, availability: async () => 'available' })
    expect(await chromeReady()).toBe(true)
    const events = await all(chrome(), [{ role: 'user', content: '1' }, { role: 'assistant', content: '2' }, { role: 'user', content: '3' }])
    expect(textOf(events)).toBe('ab')
    expect(create.mock.calls[0]![0]).toMatchObject({ initialPrompts: [{ role: 'system', content: 'sys' }, { role: 'user', content: '1' }, { role: 'assistant', content: '2' }] })
    expect(destroy).toHaveBeenCalled()
  })
})

describe('byok', () => {
  it('asks once, keeps the key locally, and refuses unsafe addresses', async () => {
    const data = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => data.set(k, v), removeItem: (k: string) => data.delete(k) })
    const p = byok()
    await expect(all(p)).rejects.toThrow('Add your AI key first')
    const form = p.setup!()!
    const field = (name: string) => form.form.find((f) => f.name === name)!
    expect(field('key').check!('', { vendor: 'claude' })).toBeTruthy()
    expect(field('key').check!('', { vendor: 'other' })).toBeUndefined()
    const url = (u: string) => field('url').check!(u, { vendor: 'other' })
    expect(url('https://a.test/v1')).toBeUndefined()
    expect(url('http://localhost:11434/v1')).toBeUndefined()
    expect(url('http://127.0.0.1/v1')).toBeUndefined()
    for (const bad of ['http://a.test', 'http://localhost.evil.test', 'javascript:alert(1)', '']) expect(url(bad), bad).toBeTruthy()

    form.submit({ vendor: 'gemini', key: 'secret', model: '' }, null as any)
    expect(p.setup!()).toBeUndefined()
    const again = p.setup!(true)!.form.find((f) => f.name === 'key')!
    expect(again.value).toBe('secret')
    // Picking another service must not send it the old key.
    expect(again.check!('secret', { vendor: 'other' })).toBe('This key is for Gemini.')
    expect(again.check!('secret', { vendor: 'gemini' })).toBeUndefined()
    expect(again.check!('new', { vendor: 'claude' })).toBeUndefined()
    reply(() => sse([{ candidates: [{ content: { parts: [{ text: 'ok' }] }, finishReason: 'STOP' }] }]))
    expect(textOf(await all(p))).toBe('ok')
    expect(calls[0]!.headers['x-goog-api-key']).toBe('secret')
    form.submit({ vendor: 'gemini', key: '' }, null as any)
    expect(data.size).toBe(0)
    data.set('qik:key', JSON.stringify({ vendor: 'other', url: 'http://evil.test', key: 'k' }))
    await expect(all(p)).rejects.toThrow('address')
  })
})

describe('embeddings', () => {
  it('returns vectors in the order of the texts', async () => {
    reply(() => Response.json({ data: [{ index: 1, embedding: [2] }, { index: 0, embedding: [1] }] }))
    const embed = openaiEmbeddings({ key: 'k' })
    expect(await embed(['a', 'b'])).toEqual([[1], [2]])
    expect(calls[0]!.body).toEqual({ model: 'text-embedding-3-small', input: ['a', 'b'], dimensions: 256 })
    expect(embed.id).toContain('text-embedding-3-small')
    await openaiEmbeddings({ url: 'http://localhost:11434/v1', model: 'nomic' })(['a'])
    expect(calls[1]).toMatchObject({ url: 'http://localhost:11434/v1/embeddings', body: { model: 'nomic', input: ['a'] } })
    expect(calls[1]!.body).not.toHaveProperty('dimensions')
  })

  it('supports Gemini and your own server', async () => {
    reply(() => Response.json({ embeddings: [{ values: [3] }] }), () => Response.json({ embeddings: [[4]] }), () => Response.json({ error: 'no' }, { status: 403 }))
    expect(await geminiEmbeddings({ key: 'k' })(['a'])).toEqual([[3]])
    expect(calls[0]!.url).toContain('/models/gemini-embedding-2:batchEmbedContents')
    expect(await proxyEmbeddings('/api')(['a'])).toEqual([[4]])
    await expect(proxyEmbeddings('/api')(['a'])).rejects.toThrow('Embeddings 403: no')
  })
})
