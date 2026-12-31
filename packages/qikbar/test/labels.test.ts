import { readdirSync } from 'node:fs'
import { expect, it } from 'vitest'
import { labels } from '../src/labels'
import { en } from '../src/labels/en'
import type { Labels } from '../src/types'

const codes = readdirSync(new URL('../src/labels', import.meta.url)).filter((f) => /^(?!en)..\.ts$/.test(f)).map((f) => f.slice(0, 2))
const slots = (s: string) => s.match(/\{.*?\}/g) ?? []

it('has ten languages', () => {
  expect(['en', ...codes].sort()).toEqual(['de', 'en', 'es', 'fr', 'it', 'ja', 'ko', 'nl', 'pt', 'zh'])
})

it.each(codes)('%s has every label with the same values', async (code) => {
  const other = await labels(code) as Labels
  expect(Object.keys(other).sort()).toEqual(Object.keys(en).sort())
  for (const key of Object.keys(en) as (keyof Labels)[]) {
    expect(other[key].trim(), key).toBe(other[key])
    expect(other[key], key).not.toBe('')
    expect(slots(other[key]), key).toEqual(slots(en[key]))
  }
})

it('takes language tags and falls back to English', async () => {
  expect(await labels('pt-BR')).toBe(await labels('pt'))
  expect(await labels('ZH_hant')).toBe(await labels('zh'))
  expect(await labels('en-GB')).toBeUndefined()
  expect(await labels('xx')).toBeUndefined()
})
