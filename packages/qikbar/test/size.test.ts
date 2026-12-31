import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, expect, it } from 'vitest'
import { bundle } from '../build'

/** Brotli bytes, from ARCHITECTURE.md. */
const budget = { boot: 1800, app: 1800, interface: 14_200, open: 18_700, engine: 4000, chunk: 4100 }

// Inside the package, so esbuild finds the same tsconfig and node_modules.
const cache = fileURLToPath(new URL('../node_modules/.cache/', import.meta.url))
mkdirSync(cache, { recursive: true })
const out = mkdtempSync(join(cache, 'size-'))
afterAll(() => rmSync(out, { recursive: true, force: true }))

it('stays small', async () => {
  const { chunks, ...sizes } = await bundle(out)
  const { 'ui-act': act, ...later } = chunks
  const checks = {
    ...Object.fromEntries(Object.entries(sizes).map(([name, { brotli }]) => [name, [brotli, budget[name as keyof typeof budget]]])),
    // The interface and what a first open adds to it.
    open: [sizes.interface.brotli + act!.brotli, budget.open],
    ...Object.fromEntries(Object.entries(later).map(([name, { brotli }]) => [name, [brotli, budget.chunk]])),
  }
  for (const [name, [bytes, limit]] of Object.entries(checks)) expect(bytes, name).toBeLessThanOrEqual(limit!)
}, 30_000)
