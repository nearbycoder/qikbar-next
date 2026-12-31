/**
 * bun extensions/shots.ts [id…]
 *
 * Takes the pictures in previews/: a page before and after an extension changed it, in Chrome. For extensions
 * whose work is on the page and not in the bar. Run `bun extensions/build.ts` first, and `bun extensions/preview.ts` after.
 */

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type ESBuild from 'esbuild'
import type { chromium as Chromium, Page } from 'playwright-core'
import type { Manifest } from '../packages/qikbar/src/types.ts'
import { DIST, fromPackage } from './meta.ts'

const esbuild: typeof ESBuild = fromPackage('esbuild')
const chromium: typeof Chromium = fromPackage('playwright-core').chromium

/** What to type, and what to do on the page afterwards. */
const SHOTS: Record<string, { title: string; args?: string[]; then?: (page: Page) => Promise<unknown> }> = {
  'dark-mode': { title: 'Toggle Dark Mode' },
  'page-dark': { title: 'Invert Page Colors' },
  'page-highlight': { title: 'Highlight on Page', args: ['harbor'] },
  'outline-elements': { title: 'Toggle Element Outlines' },
  'grid-overlay': { title: 'Show Column Grid', args: ['6', '12', '440'] },
  'page-ruler': { title: 'Measure on Page', then: async (p) => { await p.mouse.click(24, 96); await p.mouse.move(120, 150); await p.mouse.click(330, 214) } },
  'spacing-inspector': { title: 'Inspect Spacing', then: (p) => p.locator('.card').first().hover() },
  'page-focus-line': { title: 'Reading Ruler', args: ['3'], then: async (p) => { await p.mouse.move(200, 180); await p.mouse.move(200, 190) } },
  'page-reader': { title: 'Reader View' },
  'page-zoom-text': { title: 'Text Size', then: async (p) => { await p.keyboard.type('150'); await p.waitForTimeout(150); await p.keyboard.press('Enter'); await p.waitForTimeout(150); await p.keyboard.press('Escape'); await p.keyboard.press('Escape') } },
  'page-qr': { title: 'Page QR Code' },
  'page-edit': { title: 'Edit Page Text', then: async (p) => { await p.locator('h1').click(); await p.keyboard.press('Home'); await p.keyboard.press('Shift+End'); await p.keyboard.type('Anything you like') } },
  'page-scroll-auto': { title: 'Auto Scroll', args: ['200'], then: (p) => p.waitForTimeout(2500) },
}

const html = `<!doctype html><html lang="en"><meta charset="utf-8"><link rel="icon" href="data:,"><title>Morning at the harbor</title><style>
:root{color-scheme:light dark}html[data-theme=light]{color-scheme:light}html[data-theme=dark]{color-scheme:dark}
body{margin:0;font:15px/1.5 system-ui,sans-serif;background:light-dark(#fff,#14171c);color:light-dark(#1c2430,#e6eaf0)}
nav{display:flex;gap:18px;padding:12px 24px;font-size:13px;border-bottom:1px solid light-dark(#dfe4ea,#2c333d)}nav b{margin-right:auto}
main{padding:18px 24px}h1{font-size:25px;line-height:1.2;margin:0 0 8px}p{margin:0 0 12px}
.row{display:flex;gap:14px}.card{flex:1;padding:14px;margin:4px 0 14px;border-radius:8px;background:light-dark(#e4eefb,#20334d)}.card b{display:block}
</style><nav><b>Tidewater</b><span>Stories</span><span>Map</span><span>About</span></nav><main><article><h1>Morning at the harbor</h1>
<p>The first boats leave the harbor at five. By seven the gulls have the pier to themselves, and the market begins to fill.</p>
<div class="row"><div class="card"><b>High tide</b>06:42, 3.1 m</div><div class="card"><b>Low tide</b>12:55, 0.6 m</div></div>
<p>Walk to the end of the harbor wall before breakfast. The light is best there, and the bakery opens on your way back.</p>
<p>In winter the ferry runs twice a day. Buy a ticket on board, and sit on the left to see the old lighthouse.</p>
<p>The lighthouse has been empty since 1971. Its keeper planted the apple trees that still stand behind it.</p>
<p>Take the coast path home. It is longer than the road, but nobody has ever regretted it.</p></article></main>
<script type="module">import { qikbar } from '/lib/index.js'; window.bar = qikbar({ store: true, registry: '/x' }); await bar.preload(); window.ready = true</script>`

const only = process.argv.slice(2)
const all: Manifest[] = JSON.parse(readFileSync(DIST + 'x/index.json', 'utf8')).extensions
const lib = mkdtempSync(join(tmpdir(), 'qik-lib-'))
await esbuild.build({ entryPoints: [new URL('../packages/qikbar/src/index.ts', import.meta.url).pathname], bundle: true, splitting: true, format: 'esm', outdir: lib, target: 'es2022', logLevel: 'error' })
const server = Bun.serve({
  port: 0,
  fetch(req) {
    const { pathname } = new URL(req.url)
    if (pathname.startsWith('/lib/')) return new Response(Bun.file(join(lib, pathname.slice(5))))
    if (pathname.startsWith('/x/')) return new Response(Bun.file(DIST + pathname.slice(1)))
    return pathname === '/' ? new Response(html, { headers: { 'content-type': 'text/html' } }) : new Response(null, { status: 404 })
  },
})
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome-stable' })
let bad = 0
await Promise.all(Object.entries(SHOTS).filter(([id]) => !only.length || only.includes(id)).map(async ([id, { title, args = [], then }]) => {
  const context = await browser.newContext({ viewport: { width: 480, height: 400 }, colorScheme: 'light' })
  try {
    await context.addInitScript((ext) => localStorage.setItem('qik:ext', ext), JSON.stringify(all.filter((m) => m.id === id)))
    const page = await context.newPage()
    await page.goto(`http://localhost:${server.port}/`)
    await page.waitForFunction('window.ready')
    const before = await page.screenshot()
    await page.keyboard.press('Control+k')
    await page.keyboard.type(title)
    await page.waitForTimeout(250)
    await page.keyboard.press('Enter')
    await page.waitForTimeout(250)
    for (const [i, arg] of args.entries()) {
      if (i) await page.keyboard.press('Tab')
      await page.keyboard.type(arg)
    }
    if (args.length) await page.keyboard.press('Enter')
    await page.waitForTimeout(250)
    await then?.(page)
    // The bar and its messages are not part of what changed.
    await page.evaluate(() => { (window as any).bar.root.host.style.setProperty('visibility', 'hidden', 'important'); for (const x of (window as any).bar.root.querySelectorAll('.o')) x.remove() })
    await page.waitForTimeout(250)
    const after = await page.screenshot()
    if (after.equals(before)) throw new Error('nothing changed on the page')
    const data = await page.evaluate(async (shots) => {
      const canvas = document.createElement('canvas')
      canvas.width = 960
      canvas.height = 400
      const at = canvas.getContext('2d')!
      for (const [i, shot] of shots.entries()) {
        const image = new Image()
        image.src = 'data:image/png;base64,' + shot
        await image.decode()
        at.drawImage(image, i * 480, 0)
      }
      at.fillStyle = '#c8142f'
      at.fillRect(478, 0, 4, 400)
      return canvas.toDataURL('image/webp', 0.65).split(',')[1]!
    }, [before.toString('base64'), after.toString('base64')])
    const file = new URL(`previews/${id}.webp`, import.meta.url)
    writeFileSync(file, Buffer.from(data, 'base64'))
    console.log(`✓ ${id} ${(Buffer.from(data, 'base64').length / 1000).toFixed(1)} KB`)
  } catch (e: any) {
    bad++
    console.log(`✗ ${id}: ${e.message.split('\n')[0]}`)
  }
  await context.close()
}))
await browser.close()
server.stop(true)
rmSync(lib, { recursive: true })
process.exit(bad ? 1 : 0)
