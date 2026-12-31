/**
 * Compare the engine with the matcher of Qikbar 0.2.2, in Node (the JavaScript engine of Chrome).
 *
 *   bun engine/bench.ts [path to the old search.ts]    writes engine/bench.json
 *
 * Both get the same items and queries, the same limit of 50, and return item, score and positions.
 * Times include folding the query and decoding the results. The two take turns.
 */
import { $ } from 'bun'
import { mkdtemp, rm } from 'node:fs/promises'
import { cpus, tmpdir } from 'node:os'
import { basename, join } from 'node:path'

const here = import.meta.dir

const dir = await mkdtemp(join(tmpdir(), 'qik-bench-'))
try {
  const old = process.argv[2] ? await Bun.file(process.argv[2]).text() : await $`git show 74b8855:packages/qikbar/src/core/search.ts`.cwd(here).text()
  await Bun.write(join(dir, 'old.ts'), old)
  const entrypoints = [join(dir, 'old.ts'), join(here, '../packages/qikbar/src/engine.ts'), join(here, 'bench.worker.ts')]
  for (const entry of entrypoints) {
    const built = await Bun.build({ entrypoints: [entry], target: 'node', format: 'esm', minify: true })
    if (!built.success) throw new Error(built.logs.join('\n'))
    await Bun.write(join(dir, basename(entry).replace('.ts', '.mjs')), built.outputs[0]!)
  }
  const result = JSON.parse(await $`node ${dir}/bench.worker.mjs ${dir}`.text())
  const report = { machine: cpus()[0]!.model, runtime: `Node ${(await $`node --version`.text()).trim()}`, limit: 50, ...result }
  await Bun.write(join(here, 'bench.json'), JSON.stringify(report, null, 2) + '\n')
  console.log(`${report.machine}, ${report.runtime}. Median milliseconds.\n`)
  console.table(report.sizes.map((s: any) => ({ items: s.items, 'query, 0.2.2': s.query.old, 'query, new': s.query.new, 'query, JS fallback': s.query.fallback, 'first, 0.2.2': s.load.old, 'first, new': s.load.new })))
} finally {
  await rm(dir, { recursive: true, force: true })
}
