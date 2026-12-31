/**
 * bun extensions/test.ts [id…]   run every extension's tests, or just these
 *
 * Checks the source, then runs the tests in worker processes, so a crash or an
 * endless loop fails one extension and not the run.
 */

import { availableParallelism } from 'node:os'
import { bundle, check, checkAll, icons as iconSet, list, load, read, report, SRC, type Module } from './meta.ts'

const TIMEOUT = Number(process.env.EXT_TIMEOUT ?? 10_000)

if (process.argv[2] === '--worker') {
  const { runExtension } = await import('./harness.js')
  process.on('message', async (job: any) => process.send!(await runExtension(SRC + job.id + '.js', job).catch((e) => ({ count: 0, problems: [{ name: 'load', message: String(e?.message ?? e) }] }))))
  process.send!('ready')
} else {
  const started = performance.now()
  const only = process.argv.slice(2).map((a) => a.replace(/^.*\/|\.js$/g, ''))
  const ids = list(only)
  const icons = [...iconSet]
  const problems = new Map<string, string[]>()
  const jobs: { id: string; net: string[]; icons: string[]; fetches: boolean }[] = []
  const queue: { resolve(job?: (typeof jobs)[0]): void }[] = []
  let closed = false
  const add = (job: (typeof jobs)[0]) => (queue.length ? queue.shift()!.resolve(job) : jobs.push(job))
  const next = () => (jobs.length ? Promise.resolve(jobs.shift()) : closed ? Promise.resolve(undefined) : new Promise<(typeof jobs)[0] | undefined>((resolve) => queue.push({ resolve })))

  let tests = 0
  const print = (id: string, results: { name: string; message: string; screen?: string }[]) => {
    for (const r of results)
      problems.get(id)!.push(`${r.name}\n      ${r.message}${r.screen ? `\n      on screen:\n${r.screen.split('\n').slice(0, 14).map((l) => `        │ ${l.slice(0, 140)}`).join('\n')}` : ''}`)
  }

  const worker = async () => {
    let child: ReturnType<typeof Bun.spawn> | undefined
    let answer: (r: any) => void = () => {}
    const reply = (ms: number) =>
      new Promise<any>((resolve) => {
        const timer = setTimeout(resolve, ms, undefined)
        answer = (r) => (clearTimeout(timer), resolve(r))
      })
    for (let job; (job = await next()); ) {
      if (!child) {
        child = Bun.spawn(['bun', import.meta.path, '--worker'], {
          env: { ...process.env, TZ: 'UTC', LC_ALL: 'en_US.UTF-8', LANG: 'en_US.UTF-8' },
          stdio: ['ignore', 'inherit', 'inherit'],
          ipc: (m) => answer(m),
          onExit: () => answer(undefined),
        })
        await reply(TIMEOUT)
      }
      const r = reply(TIMEOUT)
      child.send(job)
      const result = await r
      if (result) {
        tests += result.count
        print(job.id, result.problems)
      } else {
        child.kill('SIGKILL')
        child = undefined
        problems.get(job.id)!.push(`crashed or did not finish within ${TIMEOUT / 1000} s: look for an endless loop`)
      }
    }
    child?.kill()
  }
  const pool = Promise.all(Array.from({ length: Math.min(ids.length, availableParallelism(), 12) }, worker))

  const mods = new Map<string, Module>()
  for (const id of ids) {
    const source = read(id)
    problems.set(id, [...source.errors])
    try {
      const mod = await load(id)
      mods.set(id, mod)
      problems.get(id)!.push(...(await check(source, mod)), ...(source.errors.length ? [] : (await bundle(source)).errors))
      if (mod.default) add({ id, net: source.hosts, icons, fetches: source.fetches })
    } catch (e: any) {
      problems.get(id)!.push(`does not load without a page: ${e.message}`)
    }
  }
  closed = true
  for (const q of queue) q.resolve()
  await pool

  // Names must be unique across the registry, so load the rest for that.
  if (only.length) for (const id of list()) if (!mods.has(id)) await load(id).then((m) => mods.set(id, m)).catch(() => {})
  const extra = checkAll(mods).filter((e) => !only.length || ids.some((id) => e.startsWith(id + ':') || e.endsWith(' ' + id)))

  const failed = report(problems, extra)
  const bad = [...problems.values()].filter((l) => l.length).length
  const time = `${((performance.now() - started) / 1000).toFixed(1)} s`
  console.log(failed ? `\n${bad} of ${ids.length} extensions failed (${time})` : `✓ ${ids.length} extension${ids.length === 1 ? '' : 's'}, ${tests} tests (${time})`)
  process.exit(failed ? 1 : 0)
}
