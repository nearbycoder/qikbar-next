/** Renders the icons and the social image from assets/logo.svg into site/public. Run by hand after changing the logo: `bun site/brand.ts`. */

import { createRequire } from 'node:module'
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dir, '..')
const out = join(import.meta.dir, 'public')
const { chromium } = createRequire(join(root, 'packages/qikbar/package.json'))('playwright-core')
const logo = readFileSync(join(root, 'assets/logo.svg'), 'utf8')
const word = readFileSync(join(root, 'assets/logo-wordmark-dark.svg'), 'utf8')
const font = (name: string) => `url(data:font/woff2;base64,${readFileSync(join(out, `fonts/${name}.woff2`)).toString('base64')})`
const ink = readFileSync(join(import.meta.dir, 'ink.blood'), 'utf8').match(/INK: str = "(.*)"/)![1]

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome-stable' })
const render = async (width: number, height: number, html: string): Promise<Buffer> => {
  const page = await browser.newPage({ viewport: { width, height } })
  await page.setContent(`<!doctype html><style>*{box-sizing:border-box;margin:0}body{width:100vw;height:100vh;overflow:hidden}svg{display:block}</style>${html}`)
  await page.evaluate(() => document.fonts.ready)
  const image = await page.screenshot()
  await page.close()
  return image
}
const icon = (size: number, inset = 0) =>
  render(size, size, `<style>body{background:#DC1F3A}svg{width:${100 - 2 * inset}%;margin:${inset}%}</style>${logo}`)

copyFileSync(join(root, 'assets/logo.svg'), join(out, 'favicon.svg'))
writeFileSync(join(out, 'icon-192.png'), await icon(192))
writeFileSync(join(out, 'icon-512.png'), await icon(512))
writeFileSync(join(out, 'icon-maskable-512.png'), await icon(512, 12))
writeFileSync(join(out, 'apple-touch-icon.png'), await icon(180, 6))

// An .ico file is a small directory in front of ordinary PNGs.
const sizes = [16, 32, 48]
const images = await Promise.all(sizes.map((n) => icon(n)))
const dir = Buffer.alloc(6 + 16 * sizes.length)
dir.writeUInt16LE(1, 2)
dir.writeUInt16LE(sizes.length, 4)
let offset = dir.length
sizes.forEach((n, i) => {
  const at = 6 + 16 * i
  dir.writeUInt8(n, at)
  dir.writeUInt8(n, at + 1)
  dir.writeUInt16LE(1, at + 4)
  dir.writeUInt16LE(32, at + 6)
  dir.writeUInt32LE(images[i]!.length, at + 8)
  dir.writeUInt32LE(offset, at + 12)
  offset += images[i]!.length
})
writeFileSync(join(out, 'favicon.ico'), Buffer.concat([dir, ...images]))

const row = (title: string, hint: string, on = false) => `<p${on ? ' class="on"' : ''}><b>${title}</b><span>${hint}</span></p>`
writeFileSync(join(out, 'og.png'), await render(1200, 630, `${ink}
<style>
  @font-face { font-family: M; src: ${font('mono')} }
  @font-face { font-family: M; font-weight: 700; src: ${font('bold')} }
  body { background: #0a0a0a; color: #f2f2f2; font: 27px/1.75 M; font-feature-settings: 'calt' 0; display: grid; grid-template-columns: 1fr 480px; gap: 48px; padding: 72px 64px; align-content: center }
  .w svg { height: 104px; margin-bottom: 44px } .w path:nth-child(2) { filter: url(#word) }
  .k { position: relative; isolation: isolate; color: #0a0a0a; font-weight: 700; padding: 0 10px; white-space: nowrap; display: inline-block; line-height: 1.4 }
  .k::before, .on::before { content: ''; position: absolute; inset: 0; z-index: -1; background: #ea2c45; border-radius: 3px; filter: url(#ink) }
  .bar { background: #161413; font-size: 23px; line-height: 1 }
  p { position: relative; isolation: isolate; padding: 0 26px; height: 72px; display: flex; align-items: center; justify-content: space-between }
  p b { font-weight: 400 } p span { color: #a0a0a0; font-size: 19px }
  .on, .on span { color: #0a0a0a } .in { height: 84px; border-bottom: 1px solid #3a3735; margin-bottom: 10px } .in b { border-right: 3px solid #ff4258; padding: 6px 3px 6px 0 }
</style>
<div><div class="w">${word}</div>a <span class="k">TINY</span> command bar<br>for <span class="k">ANY WEBSITE</span>.<br>one script tag.</div>
<div class="bar"><p class="in"><b>set</b></p>${row('Settings', 'Page', true)}${row('Set a timer', 'Extension')}${row('Set up billing', 'Command')}${row('Reset filters', 'This page')}</div>`))
await browser.close()
