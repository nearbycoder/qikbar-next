import type { AIProvider } from '../types.js'

const model = () => (globalThis as any).LanguageModel

/** Whether `chrome()` can run here. The first use may still have to download the model. */
export const chromeReady = async (): Promise<boolean> => !!model() && (await model().availability()) !== 'unavailable'

/** The browser's built-in model: private, free and offline. It answers questions but can't call tools. */
export const chrome = (): AIProvider => ({
  id: 'chrome',
  tools: false,
  async *stream({ messages, system, signal }) {
    if (!model()) throw new Error('This browser has no built-in AI.')
    const prompts = messages.filter((m) => m.role !== 'tool').map(({ role, content }) => ({ role, content }))
    const last = prompts.pop()!
    const session = await model().create({ initialPrompts: [...(system ? [{ role: 'system', content: system }] : []), ...prompts], signal })
    const reader = session.promptStreaming(last.content, { signal }).getReader()
    let content = ''
    try {
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        content += value
        yield { type: 'text', text: value }
      }
    } finally {
      session.destroy()
    }
    yield { type: 'done', message: { role: 'assistant', content } }
  },
})
