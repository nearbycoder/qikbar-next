/** `ctx.ask`: one answer without the chat. The chat uses the same configuration. */

import { proxy } from './ai/proxy.js'
import type { UI } from './internal.js'
import type { AIConfig, AIProvider } from './types.js'

type AI = AIConfig & { provider: AIProvider }

export function resolve(ui: UI): AI | undefined {
  const ai = ui.config.ai
  if (!ai) return
  const config: AIConfig = typeof ai === 'string' || 'stream' in ai ? { provider: ai } : ai
  return { ...config, provider: typeof config.provider === 'string' ? proxy(config.provider) : config.provider }
}

export const reason = (err: unknown) => (err instanceof Error && err.message) || String(err)

export const ask = async (ui: UI, prompt: string, { system, signal }: { system?: string; signal?: AbortSignal } = {}): Promise<string> => {
  const ai = resolve(ui)
  if (!ai || ai.provider.setup?.()) throw new Error(ui.t('noAI'))
  let text = ''
  for await (const e of ai.provider.stream({ messages: [{ role: 'user', content: prompt }], system, signal })) {
    if (e.type === 'text') text += e.text
    else if (e.type === 'error') throw new Error(e.error)
  }
  // Commands show this as Markdown. An image would load at once and could carry what the model read to anyone, so it becomes a link.
  return text.replace(/!(?=\[(?:\[[^[\]]*\]|[^[\]])*\]\()/g, '')
}
