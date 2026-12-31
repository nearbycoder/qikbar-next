/**
 * bun extensions/browser.ts [id…] [--shots folder]
 *
 * Installs built extensions in the real bar in Chrome, types each `demo`, presses
 * Enter and reports what went wrong. Live data is really requested. Run
 * `bun extensions/build.ts` first. Not part of the default tests.
 */

import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type ESBuild from 'esbuild'
import type { chromium as Chromium } from 'playwright-core'
import type { Manifest } from '../packages/qikbar/src/types.ts'
import { DIST, fromPackage } from './meta.ts'

const esbuild: typeof ESBuild = fromPackage('esbuild')
const chromium: typeof Chromium = fromPackage('playwright-core').chromium

const argv = process.argv.slice(2)
const at = argv.indexOf('--shots')
const shots = at >= 0 ? argv.splice(at, 2)[1] : undefined
if (shots) mkdirSync(shots, { recursive: true })
const all: Manifest[] = JSON.parse(readFileSync(DIST + 'x/index.json', 'utf8')).extensions
const picked = argv.length ? all.filter((m) => argv.includes(m.id)) : all

const lib = mkdtempSync(join(tmpdir(), 'qik-lib-'))
await esbuild.build({ entryPoints: [new URL('../packages/qikbar/src/index.ts', import.meta.url).pathname], bundle: true, splitting: true, format: 'esm', outdir: lib, target: 'es2022', logLevel: 'error' })
const html = `<!doctype html><html lang="en"><link rel="icon" href="data:,"><title>Test page</title><main><h1 id="top">Test page</h1><p>First paragraph.</p><h2 id="more">More</h2><p>Second.</p></main>
<script type="module">import { qikbar } from '/lib/index.js'; window.bar = qikbar({ store: true, registry: '/x' }); await bar.preload(); window.ready = true</script>`
const server = Bun.serve({
  port: 0,
  fetch(req) {
    const { pathname } = new URL(req.url)
    if (pathname.startsWith('/lib/')) return new Response(Bun.file(join(lib, pathname.slice(5))))
    if (pathname.startsWith('/x/')) return new Response(Bun.file(DIST + pathname.slice(1)))
    return pathname === '/' ? new Response(html, { headers: { 'content-type': 'text/html' } }) : new Response(null, { status: 404 })
  },
})
const origin = `http://localhost:${server.port}`

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome-stable' })
const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'], viewport: { width: 1000, height: 700 } })
// Every extension is installed, so this also catches ones that get in each other's way.
await context.addInitScript((ext) => localStorage.setItem('qik:ext', ext), JSON.stringify(all))
/** Everything in the bar, plus what it copied. */
const read = () => {
  const root: ShadowRoot = (window as any).bar.root
  return {
    rows: [...root.querySelectorAll('.f:not([hidden]) .r')].map((r) => (r as HTMLElement).innerText.replace(/\s+/g, ' ').trim()),
    text: (root.querySelector('dialog') as HTMLElement).innerText + '\n' + [...root.querySelectorAll('.o')].map((x) => (x as HTMLElement).innerText).join('\n'),
    title: root.querySelector('header .c')?.textContent,
    failed: !!root.querySelector('.o.error'),
    args: !!root.querySelector('header form'),
  }
}

let bad = 0
for (const m of picked) {
  const page = await context.newPage()
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (c) => c.type() === 'error' && errors.push(c.text()))
  try {
    await page.goto(origin)
    await page.waitForFunction('window.ready')
    await page.waitForTimeout(100)
    await page.keyboard.press('Control+k')
    await page.keyboard.type(m.try ?? m.title)
    await page.waitForTimeout(400)
    if (m.net) await page.waitForFunction(() => !(window as any).bar.root.querySelector('header.w'), undefined, { timeout: 9000 })
    const found = await page.evaluate(read)
    if (shots) await page.screenshot({ path: `${shots}/${m.id}-1.png` })
    await page.keyboard.press('Enter')
    await page.waitForTimeout(500)
    if (m.net) await page.waitForFunction(() => !(window as any).bar.root.querySelector('header.w'), undefined, { timeout: 9000 })
    const after = await page.evaluate(read)
    if (shots) await page.screenshot({ path: `${shots}/${m.id}-2.png` })
    for (const s of [found, after]) {
      const broken = s.text.match(/\bundefined\b|\bNaN\b|\[object \w+\]|Invalid Date/)
      if (broken) errors.push(`shows "${broken[0]}"`)
    }
    if (!found.rows.length) errors.push(`"${m.try}" finds nothing`)
    if (after.failed) errors.push(`fails: ${after.text.trim().split('\n').at(-1)}`)
    const result = after.args ? 'asks for arguments' : after.title ? `opens “${after.title}”, ${after.rows.length} rows` : after.text.trim().split('\n').at(-1)
    console.log(`${errors.length ? '✗' : '✓'} ${m.id}: “${m.try}” → ${found.rows[0]} → ${result}`)
  } catch (e: any) {
    errors.push(e.message.split('\n')[0])
    console.log(`✗ ${m.id}`)
  }
  for (const e of new Set(errors)) console.log(`    ${e}`)
  if (errors.length) bad++
  await page.close()
}
await browser.close()
server.stop(true)
rmSync(lib, { recursive: true })
console.log(`\n${picked.length - bad} of ${picked.length} fine`)
process.exit(bad ? 1 : 0)
