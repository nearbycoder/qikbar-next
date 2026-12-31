/**
 * WebMCP: agents in the browser can search and run what is in the bar.
 *
 * Chrome's origin trial has `document.modelContext`; the draft specification of December 2026
 * calls it `window.toolManager` and nests the description. Both are supported.
 */

import { agent, type AgentTool } from './agent.js'
import type { UI } from './internal.js'

export function webmcp(ui: UI): () => void {
  const manager = (window as any).toolManager
  const context = (document as any).modelContext ?? (navigator as any).modelContext
  if (!manager && !context) return () => {}
  let live: AbortController

  async function add(tool: AgentTool, signal: AbortSignal) {
    const name = 'qikbar_' + tool.name
    const { about: description, input: inputSchema } = tool
    const execute = (input: any, options?: { signal?: AbortSignal }) =>
      // The browser hides why a tool failed, so the agent gets the reason as text.
      tool.run(input ?? {}, options?.signal ?? signal).catch((err) => `Error: ${err?.message ?? err}`)
    try {
      await (manager
        ? manager.registerTool({
            name, execute, signal,
            naturalLanguageProperties: {
              description, inputSchema, outputSchema: { type: 'string' },
              annotations: { effectHint: tool.reads ? 'none' : tool.asks ? 'consequential' : 'modifies', outputTrustHint: 'untrusted' },
            },
          })
        : context.registerTool({
            name, description, inputSchema, execute,
            annotations: { readOnlyHint: !!tool.reads, consequentialHint: !!tool.asks, untrustedContentHint: true },
          }, { signal }))
    } catch (err) {
      if (!signal.aborted) console.warn('[qikbar] WebMCP:', name, err)
    }
  }

  const start = () => {
    live?.abort()
    live = new AbortController()
    const bar = agent(ui, 'agent')
    for (const tool of [bar.find, bar.run, ...bar.own()]) add(tool, live.signal)
  }
  start()
  const off = ui.on((e) => {
    // Extensions bring their own tools.
    if (e.type === 'install' || e.type === 'uninstall') start()
  })
  return () => {
    off()
    live.abort()
  }
}
