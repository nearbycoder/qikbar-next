import type { AIEvent, AIProvider } from '../types.js'
import { CUT, lines, post, type HeaderSource } from './stream.js'

export interface ProxyOptions {
  headers?: HeaderSource
  /** Default `"same-origin"`. */
  credentials?: RequestCredentials
}

/** Your own endpoint, made with `handler()` from `@qikbar/qikbar/server`. Keys stay on the server. */
export const proxy = (url: string, o: ProxyOptions = {}): AIProvider => ({
  id: 'proxy',
  async *stream({ signal, ...req }) {
    const headers = typeof o.headers === 'function' ? await o.headers() : o.headers
    const res = await post('', url, req, headers, signal, { credentials: o.credentials })
    let ended = false
    for await (const line of lines(res)) {
      if (!line) continue
      let e: AIEvent
      try { e = JSON.parse(line) } catch { break }
      ended ||= e.type === 'done' || e.type === 'error'
      yield e
    }
    // The server stopped half-way, for example during a deploy.
    if (!ended) yield { type: 'error', error: CUT }
  },
})
