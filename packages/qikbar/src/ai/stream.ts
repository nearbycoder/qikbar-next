/** What the providers share: requests, stream readers and the end of a turn. */

import type { AIEvent, AIRequest, Awaitable, Message, ToolCall } from '../types.js'

/** Plain headers, or a function called for every request (for tokens that expire). */
export type HeaderSource = Record<string, string> | (() => Awaitable<Record<string, string>>)

export interface ModelOptions {
  /** API key. In a browser everyone can read it: use `proxy()` or `byok()` there. */
  key?: string
  model?: string
  /** Base URL of a compatible API or gateway. */
  url?: string
  /** How long the model thinks: `"low"`, `"medium"`, `"high"`… Default `"low"` with the default model, otherwise the model's own. */
  effort?: string
  maxTokens?: number
  headers?: Record<string, string>
}

export async function* lines(response: Response): AsyncGenerator<string> {
  const reader = response.body!.pipeThrough(new TextDecoderStream() as ReadableWritablePair<string, any>).getReader()
  let rest = ''
  try {
    for (;;) {
      const { value, done } = await reader.read()
      const parts = (rest + (done ? '\n\n' : value)).split(/\r?\n/)
      rest = parts.pop()!
      yield* parts
      if (done) return
    }
  } finally {
    // Leaving early, for example on an error event, must also end the download.
    reader.cancel().catch(() => {})
  }
}

/** The JSON messages of a server-sent event stream. */
export async function* sse(response: Response): AsyncGenerator<any> {
  let data = ''
  for await (const line of lines(response)) {
    if (line.startsWith('data:')) data += line.slice(5)
    else if (!line && data) {
      if (data.trim() !== '[DONE]') yield JSON.parse(data)
      data = ''
    }
  }
}

export async function post(name: string, url: string, body: unknown, headers?: Record<string, string>, signal?: AbortSignal, init?: RequestInit): Promise<Response> {
  const res = await fetch(url, {
    method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal, ...init,
  })
  if (res.ok) return res
  const text = await res.text().catch(() => '')
  let detail: any
  try {
    const json = JSON.parse(text)
    detail = json.error?.message ?? json.error ?? json.message
  } catch {}
  // Without a name it is our own handler, which writes for visitors.
  if (!name && detail) throw new Error(detail)
  // A gateway's error page is no message.
  detail ||= /^\s*</.test(text) ? '' : text
  detail ||= res.statusText
  throw new Error(`${name || 'AI'} ${res.status}${detail && ': ' + String(detail).slice(0, 300)}`)
}

export function toolCall(id: string, name: string, json: string): ToolCall {
  try {
    const input = JSON.parse(json || '{}')
    if (input && typeof input === 'object' && !Array.isArray(input)) return { id, name, input }
  } catch {}
  return { id, name, input: {}, error: `Arguments must be a JSON object. Got: ${json.slice(0, 200)}` }
}

export const CUT = 'The answer was cut short.'
export const DECLINED = 'The model declined to answer.'

/**
 * The last events of a turn. After an error tools don't run, because the model may not have finished asking,
 * and later requests carry only the plain text; a declined answer is left out altogether.
 */
export function* end(content: string, calls: ToolCall[], error?: string | false, raw?: unknown): Generator<AIEvent> {
  if (error) yield { type: 'error', error }
  else for (const call of calls) yield { type: 'call', call }
  yield {
    type: 'done',
    message: error
      ? { role: 'assistant', content: error === DECLINED ? '' : content }
      : { role: 'assistant', content, calls: calls.length ? calls : undefined, raw },
  }
}

/**
 * `Message.raw`, tagged so that a different provider ignores it. On a server it comes back from the visitor,
 * who may have changed it: only what a model writes itself (`ok`) passes, so nobody can add instructions
 * for the system role, or files and images that the owner would pay for.
 */
export const rawOf = (m: Message, by: string, ok: (part: any) => unknown): any[] | undefined => {
  const raw = m.raw as { by: string; data: any[] } | undefined
  return m.role === 'assistant' && raw?.by === by && Array.isArray(raw.data) && raw.data.every((part) => part && ok(part)) ? raw.data : undefined
}

/** Messages as alternating turns, with all tool results of a turn together, for Claude and Gemini. */
export function turns(req: AIRequest, by: string, assistant: string, key: string, ok: (part: any) => unknown, parts: (m: Message) => unknown[]) {
  const out: any[] = []
  for (const m of req.messages) {
    const role = m.role === 'assistant' ? assistant : 'user'
    const own = rawOf(m, by, ok) ?? parts(m)
    const last = out.at(-1)
    if (last?.role === role) last[key].push(...own)
    else if (own.length) out.push({ role, [key]: [...own] })
  }
  return out
}
