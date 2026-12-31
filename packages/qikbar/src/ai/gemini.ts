import type { AIProvider, ToolCall } from '../types.js'
import { CUT, DECLINED, end, post, sse, turns, type ModelOptions } from './stream.js'

/** Google Gemini. Default model `gemini-helium`. */
export function gemini(o: ModelOptions = {}): AIProvider {
  const model = o.model ?? 'gemini-helium'
  const effort = o.effort ?? (o.model ? undefined : 'low')
  return {
    id: 'gemini',
    model,
    async *stream(req) {
      const names = Object.fromEntries(req.messages.flatMap((m) => m.calls ?? []).map((c) => [c.id, c.name]))
      const res = await post('Gemini', `${o.url ?? 'https://generativelanguage.googleapis.com/v1beta'}/models/${model}:streamGenerateContent?alt=sse`, {
        contents: turns(req, 'gemini', 'model', 'parts', (p) => Object.keys(p).every((k) => /^(text|thought|thoughtSignature|functionCall)$/.test(k)), (m) => m.role === 'tool'
          ? [{ functionResponse: { id: m.callId, name: names[m.callId!], response: { [m.isError ? 'error' : 'result']: m.content } } }]
          : [
              ...(m.content ? [{ text: m.content }] : []),
              ...(m.calls ?? []).map((c) => ({ functionCall: { id: c.id, name: c.name, args: c.input } })),
            ]),
        systemInstruction: req.system && { parts: [{ text: req.system }] },
        tools: req.tools?.length ? [{ functionDeclarations: req.tools.map((t) => ({ name: t.name, description: t.about, parametersJsonSchema: t.input })) }] : undefined,
        generationConfig: { maxOutputTokens: req.maxTokens ?? o.maxTokens, thinkingConfig: effort && { thinkingLevel: effort } },
      }, { ...(o.key && { 'x-goog-api-key': o.key }), ...o.headers }, req.signal)

      const parts: any[] = []
      const calls: ToolCall[] = []
      let text = ''
      let stop: string | undefined
      for await (const e of sse(res)) {
        if (e.error) throw new Error(`Gemini: ${e.error.message}`)
        const c = e.candidates?.[0]
        for (const part of c?.content?.parts ?? []) {
          parts.push(part)
          const f = part.functionCall
          if (f) calls.push({ id: (f.id ??= crypto.randomUUID()), name: f.name, input: f.args ?? {} })
          else if (part.text && !part.thought) {
            text += part.text
            yield { type: 'text', text: part.text }
          }
        }
        stop = e.promptFeedback?.blockReason ?? c?.finishReason ?? stop
      }
      const error = stop !== 'STOP' && (!stop || /^MAX|CALL/.test(stop) ? CUT : DECLINED)
      yield* end(text, calls, error, { by: 'gemini', data: parts })
    },
  }
}
