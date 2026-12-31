/** Embedding functions for `semantic: { embed }`. */

import { post, type HeaderSource, type ModelOptions } from './stream.js'

export interface Embed {
  (texts: string[], signal?: AbortSignal): Promise<number[][]>
  /** Names the model, so that saved vectors are dropped when it changes. */
  id?: string
}

export interface EmbedOptions extends Omit<ModelOptions, 'effort' | 'maxTokens'> {
  /** Vector length. Default 256, or the model's own with `url`. */
  size?: number
}

const named = (id: string, embed: Embed): Embed => Object.assign(embed, { id })

/** OpenAI (`text-embedding-3-small`), or with `url` any compatible API such as Ollama. */
export function openaiEmbeddings(o: EmbedOptions = {}): Embed {
  const model = o.model ?? 'text-embedding-3-small'
  const dimensions = o.size ?? (o.url ? undefined : 256)
  return named(model + dimensions, async (input, signal) => {
    const res = await post('Embeddings', (o.url ?? 'https://api.openai.com/v1') + '/embeddings', { model, input, dimensions }, {
      ...(o.key && { authorization: `Bearer ${o.key}` }), ...o.headers,
    }, signal)
    const { data } = await res.json() as { data: { index: number; embedding: number[] }[] }
    return data.sort((a, b) => a.index - b.index).map((d) => d.embedding)
  })
}

/** Gemini (`gemini-embedding-2`). */
export function geminiEmbeddings(o: EmbedOptions = {}): Embed {
  const model = `models/${o.model ?? 'gemini-embedding-2'}`
  const outputDimensionality = o.size ?? 256
  return named(model + outputDimensionality, async (texts, signal) => {
    const res = await post('Embeddings', `${o.url ?? 'https://generativelanguage.googleapis.com/v1beta'}/${model}:batchEmbedContents`, {
      requests: texts.map((text) => ({ model, content: { parts: [{ text }] }, embedContentConfig: { outputDimensionality } })),
    }, { ...(o.key && { 'x-goog-api-key': o.key }), ...o.headers }, signal)
    return (await res.json()).embeddings.map((e: { values: number[] }) => e.values)
  })
}

/** Your own endpoint: a `handler({ embed })` from `@qikbar/qikbar/server`. */
export const proxyEmbeddings = (url: string, o: { headers?: HeaderSource } = {}): Embed => async (texts, signal) => {
  const res = await post('Embeddings', url, { texts }, typeof o.headers === 'function' ? await o.headers() : o.headers, signal)
  return (await res.json()).embeddings
}
