import type { AIProvider, AIRequest } from '../types.js'
import { CUT, DECLINED, end, post, rawOf, sse, toolCall, type ModelOptions } from './stream.js'

export interface OpenAIOptions extends ModelOptions {
  /** Name shown in errors. */
  id?: string
  /** `"responses"` is OpenAI's own API and the default. `"chat"` is what compatible servers speak, and the default with `url`. */
  api?: 'responses' | 'chat'
  /** Set to false for models that can't call tools. */
  tools?: boolean
}

/**
 * OpenAI, or with `url` any compatible API: Ollama (`http://localhost:11434/v1`), LM Studio,
 * OpenRouter, Groq, Mistral… Default model `gpt-6-luna`; with `url` the model is required.
 */
export function openai(o: OpenAIOptions = {}): AIProvider {
  const chat = (o.api ?? (o.url ? 'chat' : 'responses')) === 'chat'
  const by = o.id ?? 'OpenAI'
  const model = o.model ?? (o.url ? undefined : 'gpt-6-luna')
  const effort = o.effort ?? (o.model || o.url ? undefined : 'low')
  const send = (req: AIRequest, path: string, body: object) =>
    post(by, (o.url ?? 'https://api.openai.com/v1') + path, { model, stream: true, ...body }, {
      ...(o.key && { authorization: `Bearer ${o.key}` }), ...o.headers,
    }, req.signal)
  const tools = (req: AIRequest) => (o.tools === false || !req.tools?.length ? undefined : req.tools)
  return { id: by, model, tools: o.tools, stream: chat ? completions : responses }

  async function* responses(req: AIRequest) {
    const res = await send(req, '/responses', {
      store: false,
      instructions: req.system,
      max_output_tokens: req.maxTokens ?? o.maxTokens,
      reasoning: effort && { effort },
      input: req.messages.flatMap((m) => m.role === 'tool'
        ? [{ type: 'function_call_output', call_id: m.callId, output: m.content }]
        : rawOf(m, by, (i) => /^(reasoning|function_call)$/.test(i.type) || (i.type === 'message' && i.role === 'assistant' && i.content.every((c: any) => /^(output_text|refusal)$/.test(c.type)))) ?? [
            ...(m.content ? [{ role: m.role, content: m.content }] : []),
            ...(m.calls ?? []).map((c) => ({ type: 'function_call', call_id: c.id, name: c.name, arguments: JSON.stringify(c.input) })),
          ]),
      tools: tools(req)?.map((t) => ({ type: 'function', name: t.name, description: t.about, parameters: t.input, strict: false })),
    })
    const items: any[] = []
    let text = ''
    let error: string | false = CUT
    for await (const e of sse(res)) {
      if (e.type === 'response.output_text.delta') {
        text += e.delta
        yield { type: 'text' as const, text: e.delta }
      } else if (e.type === 'response.output_item.done') items.push(e.item)
      else if (e.type === 'response.completed') error = false
      else if (e.type === 'response.incomplete' && e.response.incomplete_details?.reason === 'content_filter') error = DECLINED
      else if (e.type === 'response.failed' || e.type === 'error') throw new Error(`${by}: ${e.response?.error?.message ?? e.message ?? e.error?.message}`)
    }
    if (!text && items.some((i) => i.content?.[0]?.type === 'refusal')) error = DECLINED
    yield* end(text, items.filter((i) => i.type === 'function_call').map((i) => toolCall(i.call_id, i.name, i.arguments)), error, { by, data: items })
  }

  async function* completions(req: AIRequest) {
    const res = await send(req, '/chat/completions', {
      max_completion_tokens: req.maxTokens ?? o.maxTokens,
      reasoning_effort: effort,
      messages: [
        ...(req.system ? [{ role: 'system', content: req.system }] : []),
        ...req.messages.flatMap((m) => m.role === 'tool'
          ? [{ role: 'tool', tool_call_id: m.callId, content: m.content }]
          : rawOf(m, by, (p) => p.role === 'assistant' && typeof p.content === 'string') ?? [{
              role: m.role, content: m.content,
              tool_calls: m.calls?.map((c) => ({ id: c.id, type: 'function', function: { name: c.name, arguments: JSON.stringify(c.input) } })),
            }]),
      ],
      tools: tools(req)?.map((t) => ({ type: 'function', function: { name: t.name, description: t.about, parameters: t.input } })),
    })
    const parts: any[] = []
    let text = ''
    let thinking = ''
    let stop: string | undefined
    for await (const e of sse(res)) {
      if (e.error) throw new Error(`${by}: ${e.error.message ?? e.error}`)
      const choice = e.choices?.[0]
      const d = choice?.delta
      if (d?.content) {
        text += d.content
        yield { type: 'text' as const, text: d.content as string }
      }
      thinking += d?.reasoning_content ?? ''
      for (const c of d?.tool_calls ?? []) {
        // Some servers add fields to a call, such as thought signatures, that must come back.
        const p = (parts[c.index ?? parts.length] ??= { type: 'function', ...c, index: undefined, function: { name: '', arguments: '' } })
        p.id ??= c.id
        p.function.name += c.function?.name ?? ''
        p.function.arguments += c.function?.arguments ?? ''
      }
      stop = choice?.finish_reason ?? stop
    }
    const calls = parts.filter(Boolean).map((p) => {
      const call = toolCall((p.id ??= crypto.randomUUID()), p.function.name, p.function.arguments)
      p.function.arguments = JSON.stringify(call.input)
      return call
    })
    const error = stop === 'content_filter' ? DECLINED : (!stop || stop === 'length') && CUT
    yield* end(text, calls, error, {
      by, data: [{ role: 'assistant', content: text, reasoning_content: thinking || undefined, tool_calls: parts.length ? parts.filter(Boolean) : undefined }],
    })
  }
}
