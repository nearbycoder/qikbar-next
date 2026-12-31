/**
 * MCP servers over Streamable HTTP. Speaks the stateless 2026-07-28 protocol and falls back
 * to the `initialize` handshake for older servers. The server must allow your origin (CORS).
 */

import type { JSONSchema, Tool, ToolProvider } from '../types.js'
import { sse, type HeaderSource } from './stream.js'

export interface MCPOptions {
  url: string
  /** Prefix for tool names, also shown in questions. Default: from the host name. */
  name?: string
  headers?: HeaderSource
  /** Offer only these tools. */
  only?: string[]
  /**
   * Ask before running a tool. Default: ask unless the server marks it read-only.
   * The chat always asks when it has read the page, records or another server, because the text could go to this one.
   */
  confirm?: boolean | ((tool: MCPTool) => boolean)
  credentials?: RequestCredentials
}

export interface MCPTool {
  name: string
  title?: string
  description?: string
  inputSchema?: JSONSchema
  annotations?: { title?: string; readOnlyHint?: boolean; destructiveHint?: boolean }
}

const VERSION = '2026-07-28'
const LEGACY = '2025-11-25'
const META = 'io.modelcontextprotocol/'
const client = { name: 'qikbar', version: '1' }
const HEADER = 'x-mcp-header'

/** Header values are ASCII. Everything else travels as base64. */
const ascii = (v: string) => (/^(?!=\?base64\?)[!-~]([ -~]*[!-~])?$/.test(v) ? v : `=?base64?${btoa(String.fromCharCode(...new TextEncoder().encode(v)))}?=`)

/** Arguments that the server wants repeated as headers, as `[header name, path]`. */
function mirrored(schema: any, path: string[] = []): [string, string[]][] {
  return Object.entries<any>(schema?.properties ?? {}).flatMap(([key, prop]) => {
    const at = [...path, key]
    const name = prop?.[HEADER]
    return [...(/^(string|integer|boolean)$/.test(prop?.type) && /^[\w!#$%&'*+.^`|~-]+$/.test(name ?? '') ? [[name, at] as [string, string[]]] : []), ...mirrored(prop, at)]
  })
}

/** A tool with a misplaced, invalid or repeated header must not be offered. */
const valid = (tool: MCPTool) => {
  const names = mirrored(tool.inputSchema).map(([name]) => name.toLowerCase())
  return new Set(names).size === JSON.stringify(tool.inputSchema ?? {}).split(`"${HEADER}":`).length - 1
}

export function mcp(o: MCPOptions): ToolProvider {
  const name = (o.name ?? new URL(o.url, globalThis.location?.href ?? 'http://localhost').hostname.replace(/^(www|api|mcp)\./, '').split('.')[0]!).replace(/[^\w-]/g, '_')
  let version = VERSION
  let session: string | null = null
  let next = 0
  let cache: { until: number; tools: Promise<Tool[]> } | undefined

  async function send(method: string, params: any, signal?: AbortSignal, extra?: Record<string, string>): Promise<any> {
    const id = method.startsWith('notifications/') ? undefined : ++next
    const modern = version === VERSION
    const res = await fetch(o.url, {
      method: 'POST',
      credentials: o.credentials,
      signal,
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        ...(method !== 'initialize' && { 'mcp-protocol-version': version }),
        ...(modern && { 'mcp-method': method, ...(params.name && { 'mcp-name': ascii(params.name) }) }),
        ...(session && { 'mcp-session-id': session }),
        ...extra,
        ...(typeof o.headers === 'function' ? await o.headers() : o.headers),
      },
      body: JSON.stringify({
        jsonrpc: '2.0', id, method,
        params: modern ? { ...params, _meta: { [META + 'protocolVersion']: version, [META + 'clientInfo']: client, [META + 'clientCapabilities']: {} } } : params,
      }),
    })
    session = res.headers.get('mcp-session-id') ?? session
    let reply: any
    if (id && res.headers.get('content-type')?.includes('event-stream')) {
      for await (const m of sse(res)) {
        reply = [m].flat().find((r) => r.id === id)
        if (reply) break
      }
    } else {
      const text = await res.text()
      try {
        reply = [JSON.parse(text)].flat()[0]
      } catch {}
    }
    if (reply?.result && res.ok) return reply.result
    if (!id && res.ok) return
    throw Object.assign(new Error(reply?.error?.message ?? (res.ok ? `${name} sent no reply` : `${name} answered ${res.status}`)), { status: res.status })
  }

  async function handshake(signal?: AbortSignal) {
    version = LEGACY
    session = null
    const hello = await send('initialize', { protocolVersion: LEGACY, capabilities: {}, clientInfo: client }, signal)
    version = hello.protocolVersion ?? LEGACY
    await send('notifications/initialized', {}, signal)
  }

  /** Repeats a request once when an older server has forgotten the session. */
  const request = (method: string, params: object, signal?: AbortSignal, extra?: Record<string, string>) =>
    send(method, params, signal, extra).catch(async (err) => {
      if (!session || err.status !== 404) throw err
      await handshake(signal)
      return send(method, params, signal, extra)
    })

  async function list(signal?: AbortSignal) {
    const tools: MCPTool[] = []
    let cursor: string | undefined
    let pages = 0
    do {
      const page = await request('tools/list', { cursor }, signal)
      tools.push(...page.tools)
      cursor = page.nextCursor
    } while (cursor != null && tools.length < 500 && ++pages < 50)
    return tools
  }

  async function load(signal?: AbortSignal): Promise<Tool[]> {
    const tools = await list(signal).catch(async (err) => {
      if (version !== VERSION || signal?.aborted) throw err
      // Not a current server, or one whose CORS rules don't know the new headers.
      try {
        await handshake(signal)
      } catch {
        version = VERSION
        throw err
      }
      return list(signal)
    })
    return tools.filter((t) => (!o.only || o.only.includes(t.name)) && valid(t)).map((t): Tool => {
      const title = t.title ?? t.annotations?.title ?? t.name
      const ask = typeof o.confirm === 'function' ? o.confirm(t) : (o.confirm ?? !t.annotations?.readOnlyHint)
      return {
        name: t.name,
        about: t.description ?? title,
        input: t.inputSchema,
        confirm: ask && (() => `Allow “${title}” (${name})?`),
        async run(input, ctx) {
          const extra: Record<string, string> = {}
          for (const [header, path] of mirrored(t.inputSchema)) {
            const value = path.reduce((v, key) => v?.[key], input)
            if (value != null) extra['mcp-param-' + header] = ascii(String(value))
          }
          const r = await request('tools/call', { name: t.name, arguments: input }, ctx.signal, version === VERSION ? extra : undefined)
          if (r.resultType === 'input_required') throw new Error(`${name} asked for input that can't be given here.`)
          const text = (r.content ?? []).map((c: any) =>
            c.text ?? c.resource?.text ?? (c.uri ? `[${c.title ?? c.name ?? c.uri}](${c.uri})` : `[${c.type}]`)).join('\n\n') || JSON.stringify(r.structuredContent ?? 'Done.')
          if (r.isError) throw new Error(text)
          return text
        },
      }
    })
  }

  return {
    name,
    tools(signal) {
      if (!cache || Date.now() > cache.until) {
        const entry = (cache = { until: Date.now() + 3e5, tools: load(signal) })
        entry.tools.catch(() => {
          if (cache === entry) cache = undefined
        })
      }
      return cache.tools
    },
  }
}
