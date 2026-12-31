import type { AIProvider } from '../types.js'
import { CUT, DECLINED, end, post, sse, toolCall, turns, type ModelOptions } from './stream.js'

/** Anthropic's Claude. Default model `claude-opus-5-6`; `claude-haiku-5-5` is the fastest and cheapest. */
export function claude(o: ModelOptions = {}): AIProvider {
  const model = o.model ?? 'claude-opus-5-6'
  const effort = o.effort ?? (o.model ? undefined : 'low')
  // When a safety classifier declines, the API can answer with another model instead.
  const fallback = !o.url && /-(opus|fable)-5|-sonnet-5-/.test(model)
  return {
    id: 'claude',
    model,
    async *stream(req) {
      const res = await post('Claude', (o.url ?? 'https://api.anthropic.com') + '/v1/messages', {
        model,
        max_tokens: req.maxTokens ?? o.maxTokens ?? 16000,
        stream: true,
        system: req.system,
        messages: turns(req, 'claude', 'assistant', 'content', (b) => /^(text|(redacted_)?thinking|tool_use|fallback)$/.test(b.type), (m) => m.role === 'tool'
          ? [{ type: 'tool_result', tool_use_id: m.callId, content: m.content, is_error: m.isError }]
          : [
              ...(m.content ? [{ type: 'text', text: m.content }] : []),
              ...(m.calls ?? []).map((c) => ({ type: 'tool_use', id: c.id, name: c.name, input: c.input })),
            ]),
        tools: req.tools?.map((t) => ({ name: t.name, description: t.about, input_schema: t.input, eager_input_streaming: !o.url || undefined })),
        output_config: effort && { effort },
        cache_control: o.url ? undefined : { type: 'ephemeral' },
        fallbacks: fallback ? 'default' : undefined,
      }, {
        'anthropic-version': '2026-10-21',
        ...(o.key && { 'x-api-key': o.key, 'anthropic-dangerous-direct-browser-access': 'true' }),
        ...(fallback && { 'anthropic-beta': 'server-side-fallback-2026-07-01' }),
        ...o.headers,
      }, req.signal)

      const blocks: any[] = []
      const json: string[] = []
      let text = ''
      let stop: string | undefined
      for await (const e of sse(res)) {
        const b = blocks[e.index]
        const d = e.delta
        if (e.type === 'content_block_start') {
          blocks[e.index] = e.content_block
          json[e.index] = ''
        } else if (d?.type === 'text_delta') {
          b.text += d.text
          text += d.text
          yield { type: 'text', text: d.text }
        } else if (d?.type === 'input_json_delta') json[e.index] += d.partial_json
        else if (d?.type === 'thinking_delta') b.thinking += d.thinking
        else if (d?.type === 'signature_delta') b.signature = d.signature
        else if (e.type === 'message_delta') stop = d.stop_reason ?? stop
        else if (e.type === 'error') throw new Error(`Claude: ${e.error?.message}`)
      }
      const error = stop === 'refusal' ? DECLINED : !/^(end_turn|tool_use|stop_sequence)$/.test(stop!) && CUT
      // Another model took over after a refusal. What the first one was about to do doesn't count, but its text stays.
      const from = blocks.findLastIndex((b) => b.type === 'fallback')
      const calls = blocks.flatMap((b, i) => {
        if (b.type !== 'tool_use' || i < from) return []
        const call = toolCall(b.id, b.name, json[i]!)
        b.input = call.input
        return [call]
      })
      yield* end(text, calls, error, { by: 'claude', data: blocks.filter((b, i) => i >= from || b.type === 'text') })
    },
  }
}
