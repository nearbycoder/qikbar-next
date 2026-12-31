/**
 * The server side of `ai: '/api/qikbar'`: keeps your key on the server and streams answers to the bar.
 * `handler()` takes a web `Request` and returns a `Response`, so it works in Next, Hono, Astro, SvelteKit,
 * Bun, Deno and Workers. Wrap it with `toNode()` for Express and `node:http`.
 */

import type { AIProvider, AIRequest, Awaitable } from '../types.js'

export { claude } from '../ai/claude.js'
export { openai } from '../ai/openai.js'
export { gemini } from '../ai/gemini.js'
export { openaiEmbeddings, geminiEmbeddings } from '../ai/embed.js'

export interface HandlerOptions {
  /** Answers chat requests. */
  provider?: AIProvider
  /** Answers `proxyEmbeddings()` requests. */
  embed?: (texts: string[], signal: AbortSignal) => Promise<number[][]>
  /** Your instructions, placed before the bar's. */
  system?: string
  /**
   * Who may spend your credit: check the session and return true, false for 401, or your own response.
   * Without it the route is closed. `() => true` opens it to everyone, so set `limit` too.
   * To read the body, use `request.clone()`.
   */
  authorize: (request: Request) => Awaitable<boolean | Response>
  /** Return false to answer 429. Count requests per user or address here. */
  limit?: (request: Request) => Awaitable<boolean>
  /** Other sites that may call this, such as `https://app.example.com`. The site it runs on always may. */
  origins?: string[]
  limits?: {
    /** Request size. Default 500,000 bytes. */
    bytes?: number
    /** Messages in a chat. Default 100. */
    messages?: number
    /** Longest answer, in tokens. Default 16,000. */
    tokens?: number
    /** Texts per embedding request. Default 256. */
    texts?: number
  }
  /** Set to false to ignore the instructions or tools that the page sends. */
  accept?: { system?: boolean; tools?: boolean }
  headers?: Record<string, string>
  /** What went wrong upstream. Visitors only see "The AI request failed." Default: `console.error`. */
  onError?: (error: unknown) => void
}

const FAILED = 'The AI request failed.'
const CLOSED = 'This AI route is closed because handler() has no `authorize`. Pass a function that checks the session and returns true, or `authorize: () => true` to open it to everyone.'

/**
 * Requests being answered. Node links a request's signal weakly: without a reference the request is
 * garbage-collected, a disconnect goes unnoticed and the provider keeps generating.
 */
const running = new Set<Request>()

const isText = (v: unknown): v is string => typeof v === 'string'

/** The body as text, or undefined when it is larger than allowed. */
async function read(request: Request, max: number) {
  if (Number(request.headers.get('content-length')) > max) return
  const reader = request.body?.getReader()
  const decoder = new TextDecoder()
  let text = ''
  for (let size = 0; reader;) {
    const { value, done } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > max) {
      reader.cancel().catch(() => {})
      return
    }
    text += decoder.decode(value, { stream: true })
  }
  return text + decoder.decode()
}

/** Why a chat request is malformed, or undefined. */
function problem({ messages, system, tools, maxTokens }: any) {
  if (!Array.isArray(messages) || !messages.length || messages.some((m) =>
    !m || !['user', 'assistant', 'tool'].includes(m.role) || !isText(m.content) || !(m.calls === undefined || Array.isArray(m.calls)))) return 'Invalid messages'
  if (system !== undefined && !isText(system)) return 'Invalid system prompt'
  if (tools !== undefined && !(Array.isArray(tools) && tools.length <= 128 && tools.every((t) => t && isText(t.name) && isText(t.about)))) return 'Invalid tools'
  if (maxTokens !== undefined && !(maxTokens >= 1)) return 'Invalid maxTokens'
}

export function handler(o: HandlerOptions): (request: Request) => Promise<Response> {
  const { bytes = 5e5, messages: maxMessages = 100, tokens = 16000, texts: maxTexts = 256 } = o.limits ?? {}
  let told = false
  const fail = o.onError ?? ((err) => console.error('[qikbar]', err))

  return async (request) => {
    const headers = new Headers({ 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', vary: 'origin' })
    const reply = (status: number, body: object) => {
      headers.set('content-type', 'application/json')
      return new Response(JSON.stringify(body), { status, headers })
    }
    const no = (status: number, error: string) => reply(status, { error })

    // Browsers send Origin with every POST, so other sites can't spend your credit through a visitor.
    const origin = request.headers.get('origin')
    if (origin) {
      const listed = o.origins?.includes(origin)
      const hosts = [new URL(request.url).host, request.headers.get('host'), request.headers.get('x-forwarded-host')]
      if (!listed && !hosts.includes(origin.replace(/^https?:\/\//, ''))) return no(403, 'Origin not allowed')
      if (listed) {
        headers.set('access-control-allow-origin', origin)
        headers.set('access-control-allow-headers', 'content-type, authorization')
      }
    }
    for (const name in o.headers) headers.set(name, o.headers[name]!)

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    if (request.method !== 'POST') return no(405, 'Method not allowed')
    if (!o.authorize && !told) {
      told = true
      fail(new Error(CLOSED))
    }
    const ok = await o.authorize?.(request)
    if (ok instanceof Response) return ok
    if (!ok) return no(401, 'You don’t have access to AI answers.')
    if (o.limit && !(await o.limit(request))) return no(429, 'Too many questions. Try again later.')

    let body: any
    try {
      const text = await read(request, bytes)
      if (text === undefined) return no(413, 'This chat is too long. Start a new one.')
      body = JSON.parse(text)
    } catch {}
    if (!body || typeof body !== 'object') return no(400, 'Invalid JSON')

    const stop = new AbortController()
    const end = () => { running.delete(request) }
    const quit = () => {
      end()
      stop.abort()
    }

    const follow = () => {
      running.add(request)
      if (request.signal.aborted) quit()
      else request.signal.addEventListener('abort', quit, { once: true })
    }

    if (o.embed && body.texts !== undefined) {
      if (!Array.isArray(body.texts) || !body.texts.length || !body.texts.every(isText)) return no(400, 'Invalid texts')
      if (body.texts.length > maxTexts) return no(413, 'Too many texts')
      follow()
      try {
        return reply(200, { embeddings: await o.embed(body.texts, stop.signal) })
      } catch (err) {
        if (!stop.signal.aborted) fail(err)
        return no(502, FAILED)
      } finally {
        end()
      }
    }
    if (!o.provider) return no(404, 'Not found')

    const wrong = problem(body)
    if (wrong) return no(400, wrong)
    if (body.messages.length > maxMessages) return no(413, 'This chat is too long. Start a new one.')
    follow()
    const events = o.provider.stream({
      messages: body.messages,
      system: [o.system, o.accept?.system !== false && body.system].filter(Boolean).join('\n\n') || undefined,
      tools: o.accept?.tools === false ? undefined : (body.tools as AIRequest['tools']),
      maxTokens: Math.min(Math.floor(body.maxTokens ?? tokens), tokens),
      signal: stop.signal,
    })[Symbol.asyncIterator]()

    const encoder = new TextEncoder()
    headers.set('content-type', 'application/x-ndjson; charset=utf-8')
    headers.set('x-accel-buffering', 'no')
    return new Response(new ReadableStream({
      async pull(controller) {
        const send = (event: object) => controller.enqueue(encoder.encode(JSON.stringify(event) + '\n'))
        try {
          const { value, done } = await events.next()
          if (!done) return send(value)
          end()
          controller.close()
        } catch (err) {
          if (!stop.signal.aborted) {
            fail(err)
            send({ type: 'error', error: FAILED })
          }
          end()
          controller.close()
        }
      },
      cancel: quit,
    }), { headers })
  }
}

interface NodeRequest extends AsyncIterable<any> {
  method?: string
  url?: string
  headers: Record<string, string | string[] | undefined>
  /** Set when a body parser such as `express.json()` ran first. */
  body?: unknown
}

interface NodeResponse {
  on(event: 'close', listener: () => void): unknown
  once(event: 'drain', listener: () => void): unknown
  writeHead(status: number, headers: Record<string, string> | string[]): unknown
  write(chunk: Uint8Array): boolean
  end(): unknown
}

/** `app.post('/api/qikbar', toNode(handler({ provider, authorize })))` */
export const toNode = (handle: (request: Request) => Promise<Response>) => async (req: NodeRequest, res: NodeResponse) => {
  const gone = new AbortController()
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined
  res.on('close', () => {
    gone.abort()
    reader?.cancel().catch(() => {})
  })
  const headers = new Headers()
  for (const name in req.headers) if (name[0] !== ':') headers.set(name, String(req.headers[name]))
  const parsed = req.body !== undefined
  // The body was parsed and is written again, so its length changes.
  if (parsed) headers.delete('content-length')
  // Nothing catches what is thrown here, and Node would exit: one malformed request must not end the server.
  let request: Request
  try {
    request = new Request(new URL(req.url?.replace(/^\/+/, '/') ?? '/', `http://${headers.get('host') || 'localhost'}`), {
      method: req.method,
      headers,
      signal: gone.signal,
      body: /^(GET|HEAD)$/.test(req.method ?? 'GET') ? undefined : parsed ? (isText(req.body) ? req.body : JSON.stringify(req.body)) : (ReadableStream as any).from(req),
      duplex: 'half',
    } as RequestInit)
  } catch {
    res.writeHead(400, {})
    return void res.end()
  }
  let begun = false
  try {
    const response = await handle(request)
    // Pairs, because there can be several cookies.
    res.writeHead(response.status, [...response.headers].flat())
    begun = true
    reader = response.body?.getReader()
    for (; reader;) {
      const { value, done } = await reader.read()
      if (done || gone.signal.aborted) break
      if (!res.write(value)) await new Promise<void>((resolve) => { res.once('drain', resolve); res.on('close', resolve) })
    }
  } catch (err) {
    console.error('[qikbar]', err)
    if (!begun) res.writeHead(500, {})
  }
  if (gone.signal.aborted) reader?.cancel().catch(() => {})
  else res.end()
}
