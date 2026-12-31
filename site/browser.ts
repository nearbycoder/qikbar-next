/**
 * bun site/browser.ts [name] [--shots folder]
 *
 * Drives real Chrome, or Firefox with BROWSER=firefox, against the built site on its real server, and against another website that
 * loads `q.js` from it. Run `bun run build` first. PORT is the first of the two ports to use. Not part of the default tests.
 */

import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { BrowserContextOptions, Page } from 'playwright-core'
import { fromPackage } from '../extensions/meta.ts'

const { devices, ...engines } = fromPackage('playwright-core') as typeof import('playwright-core')
const { handler, toNode } = await import('../packages/qikbar/dist/server.js')

const at = process.argv.indexOf('--shots')
const shots = at > 0 ? process.argv[at + 1] : undefined
if (shots) mkdirSync(shots, { recursive: true })

const root = join(import.meta.dir, '..')
const port = Number(process.env.PORT ?? 4310)
const site = `http://localhost:${port}`
const server = spawn(join(root, 'target/site/server'), [join(root, 'site/dist')], { env: { ...process.env, PORT: String(port) }, stdio: 'inherit' })
for (let i = 0; i < 50 && !(await fetch(site + '/healthz').catch(() => null)); i++) await Bun.sleep(50)

// Another website. Its styles are hostile, or its policy is strict, and it has an AI endpoint.
const provider = {
  id: 'test',
  async *stream({ messages }: any) {
    const last = messages.at(-1)
    if (last.role == 'user' && /invoice/.test(last.content)) {
      const call = { id: 'c1', name: 'find', input: { query: 'invoice' } }
      yield { type: 'call', call }
      yield { type: 'done', message: { role: 'assistant', content: '', calls: [call] } }
      return
    }
    if (last.role == 'tool' && /^\d+ Make an invoice/.test(last.content)) {
      const call = { id: 'c2', name: 'run', input: { id: parseInt(last.content) } }
      yield { type: 'call', call }
      yield { type: 'done', message: { role: 'assistant', content: '', calls: [call] } }
      return
    }
    for (const text of ['Hello **from', ' the server**. ', `You said: ${last.content}`]) yield { type: 'text', text }
    yield { type: 'done', message: { role: 'assistant', content: 'Hello' } }
  },
}
const { createServer } = await import('node:http')
const ai = toNode(handler({ provider: provider as any, authorize: () => true }))
const hostile = `* { all: revert; box-sizing: content-box !important; color: red !important; font: 30px serif !important; margin: 9px !important } dialog, input, button { display: none !important; opacity: .1 !important } ::backdrop { background: red !important }`
const guest = createServer((req, res) => {
  const { pathname, searchParams: q } = new URL(req.url!, 'http://x')
  if (pathname == '/ai') return void ai(req, res)
  if (pathname != '/') return void res.writeHead(404).end()
  const headers: Record<string, string> = { 'content-type': 'text/html' }
  if (q.has('strict')) headers['content-security-policy'] = `default-src 'none'; script-src ${site}; connect-src ${site}; img-src data:`
  res.writeHead(200, headers).end(`<!doctype html><html lang="en"><link rel="icon" href="data:,"><title>Guest</title><meta name="viewport" content="width=device-width">
${q.has('hostile') ? `<style>${hostile}</style>` : ''}<nav><a href="/?billing">Billing</a> <a href="/?team">Team</a></nav><h1>Guest</h1>
<button data-qikbar="Make an invoice">New</button>
<img name="currentScript" src="data:," alt="" hidden>
<script src="${site}/q.js" ${q.get('tag') ?? ''} async></script>`)
}).listen(port + 1)
const other = `http://localhost:${port + 1}`

const kind = (process.env.BROWSER ?? 'chromium') as 'chromium' | 'firefox'
const chrome = kind == 'chromium'
const browser = await engines[kind].launch(chrome ? { executablePath: process.env.CHROME ?? '/usr/bin/google-chrome-stable' } : { firefoxUserPrefs: { 'dom.events.testing.asyncClipboard': true } })
const only = process.argv[2]?.startsWith('--') ? undefined : process.argv[2]
let failed = 0

/** The bar as people see it. Locators reach into open shadow roots. */
const search = (page: Page) => page.locator('header > input:visible')
const rows = (page: Page) => page.locator('.f:not([hidden]) .r .t').allTextContents()
const wait = (page: Page, title: string) => page.locator('.f:not([hidden]) .r .t', { hasText: title }).first().waitFor()
const open = async (page: Page) => {
  await page.keyboard.press('Control+k')
  await search(page).waitFor()
}
const shot = (page: Page, name: string) => shots && page.screenshot({ path: join(shots, name + '.png') })

async function test(name: string, url: string, run: (page: Page, requests: string[]) => Promise<void>, options: BrowserContextOptions = {}) {
  if (only && !name.includes(only)) return
  const context = await browser.newContext({ viewport: { width: 1200, height: 800 }, ...(chrome && { permissions: ['clipboard-read', 'clipboard-write'] }), ...options })
  // Only this machine: no visit is counted and no live service is asked.
  await context.route((u) => u.hostname != 'localhost', (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }))
  const page = await context.newPage()
  page.setDefaultTimeout(4000)
  const problems: string[] = []
  const requests: string[] = []
  page.on('request', (r) => requests.push(r.url()))
  page.on('pageerror', (e) => problems.push(e.stack || e.message))
  // Firefox reports the interface as failed when a page is left while it loads, as an object without text.
  page.on('console', (m) => { if (m.type() == 'error' && !/WebAssembly|^JSHandle@object$|Shader, line 2/.test(m.text())) problems.push(m.text()) })
  try {
    await page.goto(url)
    await page.evaluate(() => document.querySelector('[data-qikbar]')?.addEventListener('click', () => { document.title = 'made' }))
    await run(page, requests)
    assert.deepEqual(problems, [])
    console.log('ok   ' + name)
  } catch (e: any) {
    failed++
    await shot(page, 'failed-' + name.replace(/\W+/g, '-'))
    console.log(`FAIL ${name}\n${e.message.split('\n').slice(0, 12).join('\n')}\n${problems.join('\n')}`)
  }
  await context.close()
}

/** Whatever is wider than the page. */
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)

await test('landing page: the bar in the page', site, async (page) => {
  await page.locator('#bar .r').first().waitFor()
  await shot(page, 'landing')
  await open(page)
  await page.keyboard.type('15% of 240')
  await wait(page, '36')
  await search(page).fill('theming')
  await wait(page, 'Look and language')
  await search(page).fill('')
  await page.locator('.find').click()
  await page.keyboard.type('docs')
  assert.equal((await rows(page))[0], 'Read the docs')
  await page.keyboard.press('Enter')
  await page.waitForURL('**/docs')
})

await test('mod+K on every kind of page', site + '/docs', async (page) => {
  for (const path of ['/docs', '/docs/theming', '/extensions', '/extensions/uuid', '/themes', '/nope']) {
    // A missing page is logged as one.
    if (path == '/nope') { await page.goto(site + '/404'); } else await page.goto(site + path)
    await page.keyboard.press('Control+k')
    await search(page).waitFor()
    await page.keyboard.type('uuid')
    await wait(page, 'UUID')
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')
  }
})

await test('marketplace: adding puts it in the bar at once', site + '/extensions', async (page) => {
  await shot(page, 'extensions')
  await page.locator('#q').fill('uuid')
  await page.locator('#found [data-add=uuid]').click()
  assert.equal(await page.locator('#tray-tag').textContent(), '<script src="https://qikbar.com/q.js" data-use="uuid" async></script>')
  await open(page)
  await page.keyboard.type('generate uuid')
  await wait(page, 'Generate UUID')
  await page.keyboard.press('Enter')
  await page.waitForFunction(async () => /^[\da-f]{8}-/.test(await navigator.clipboard.readText()))
  await page.locator('#q').fill('')
  await page.locator('#list [data-add=text-case]').click()
  assert.equal(await page.locator('#tray-npx').textContent(), 'npx @qikbar/qikbar add uuid text-case')
  await page.reload()
  await open(page)
  await page.keyboard.type('change case')
  await wait(page, 'Change Case')
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await page.locator('.tray summary').click()
  await page.waitForTimeout(150)
  await shot(page, 'extensions-tray')
  await page.locator('#tray-set [data-drop=uuid]').click()
  assert.equal(await page.locator('.tray strong').textContent(), '1 extension')
  await page.locator('[data-clear]').click()
  assert.equal(await page.locator('.tray').isVisible(), false)
  assert.equal(await page.locator('[data-add][aria-pressed=true]').count(), 0)
})

await test('marketplace: search, keyboard, history', site + '/extensions', async (page) => {
  const box = page.locator('#q')
  const first = page.locator('#found b').first()
  const at = () => page.evaluate(() => document.activeElement!.id || document.activeElement!.textContent)
  // Forgives a typo, and offers the closest when nothing fits.
  await box.fill('pasword')
  await page.locator('#found b', { hasText: 'Password' }).first().waitFor()
  await box.fill('zzqqxx')
  await page.locator('.none h2', { hasText: 'zzqqxx' }).waitFor()
  await page.locator('[data-reset]').click()
  assert.equal(await at(), 'q')
  assert.ok(await page.locator('#list').isVisible())
  // The arrows go through the rows and back to the box.
  await page.keyboard.type('uuid')
  await first.waitFor()
  await page.keyboard.press('ArrowDown')
  assert.match((await at())!, /UUID/)
  await page.keyboard.press('ArrowUp')
  assert.equal(await at(), 'q')
  // Enter opens the best one, and Back brings the search back.
  await page.waitForURL('**/extensions?q=uuid')
  await page.keyboard.press('Enter')
  await page.waitForURL('**/extensions/uuid')
  await page.goBack()
  await first.waitFor()
  assert.equal(await box.inputValue(), 'uuid')
  await page.keyboard.press('Tab')
  await box.focus()
  await page.keyboard.press('Escape')
  assert.equal(await box.inputValue(), '')
  // A category is a jump, also from a search.
  await box.fill('uuid')
  await first.waitFor()
  await page.locator('.cats a', { hasText: 'Text' }).click()
  await page.locator('.cats [aria-current]', { hasText: 'Text' }).waitFor()
  assert.equal(await box.inputValue(), '')
  assert.match(page.url(), /#text$/)
})

await test('marketplace: without scripts', site + '/extensions', async (page) => {
  assert.ok((await page.locator('#list li:visible').count()) > 10)
  assert.equal(await page.locator('main button:visible, main input:visible').count(), 0)
}, { javaScriptEnabled: false })

await test('themes: a swatch changes the bar', site + '/themes', async (page) => {
  await page.locator('[data-theme-name=nord]').click()
  assert.match((await page.locator('#theme-code').textContent())!, /theme: 'nord'/)
  await open(page)
  await page.waitForTimeout(200)
  await shot(page, 'theme-nord')
  const selected = () => page.locator('.r[aria-selected=true]').evaluate((el) => getComputedStyle(el).backgroundColor)
  assert.equal(await selected(), 'rgb(136, 192, 208)')
  await page.keyboard.press('Escape')
  await page.locator('#knobs [name=accent]').fill('#0a7f5a')
  await page.keyboard.press('Control+k')
  await page.waitForTimeout(200)
  assert.equal(await selected(), 'rgb(10, 127, 90)')
  await page.keyboard.press('Escape')
  // What was not changed is not written, so the bar keeps its light and dark sides.
  await page.locator('#knobs [type=reset]').click()
  await page.locator('#knobs [name=radius]').fill('4px')
  assert.equal(await page.locator('#theme-code').textContent(), "qikbar({\n  theme: {\n    radius: '4px',\n  },\n})")
  assert.equal(await page.locator('#theme-tag').textContent(), '<style>\n  :root {\n    --qik-radius: 4px;\n  }\n</style>\n<script src="https://qikbar.com/q.js" async></script>')
})

await test('themes: effects and a shader of your own', site + '/themes', async (page) => {
  const text = (id: string) => page.locator(id).textContent()
  const effect = page.locator('#knobs [name=shader]')
  await page.locator('[data-theme-name=blood]').click()
  assert.equal(await effect.inputValue(), 'blood')
  assert.equal(await text('#theme-tag'), '<script src="https://qikbar.com/q.js" data-theme="blood" async></script>')
  await page.locator('#knobs [name=accent]').fill('#00aa00')
  assert.match((await text('#theme-code'))!, /shader: 'blood',\n    accent: '#00aa00',/)
  await page.locator('[data-theme-name=blood]').click()
  await effect.selectOption('')
  assert.match((await text('#theme-code'))!, /\.\.\.blood,\n    shader: '',/)
  await page.locator('[data-theme-name=nord]').click()
  await effect.selectOption('chrome')
  assert.match((await text('#theme-code'))!, /\.\.\.nord,\n    shader: 'chrome',/)
  assert.match((await text('#theme-tag'))!, /--qik-accent: #88c0d0;[^]*<\/style>\n<script src="[^"]+" data-shader="chrome" async>/)
  if (!await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))) return
  await page.locator('#shader').fill('vec4 paint(vec2 p) {\n  return vec4(oops, 1);\n}')
  await page.locator('#shader-says', { hasText: /line 2.*oops/ }).waitFor()
  assert.equal(await effect.inputValue(), 'own')
  await page.locator('#shader').fill('vec4 paint(vec2 p) { return vec4(0, 1, 0, cover(bar(p))); }')
  await page.locator('#bar').scrollIntoViewIfNeeded()
  await page.locator('.fx canvas').waitFor()
  assert.equal(await text('#shader-says'), '')
  assert.match((await text('#theme-code'))!, /shader: `\nvec4 paint/)
  await shot(page, 'theme-shader')
  await page.goto(site + '/themes?preset=nord')
  assert.equal(await page.locator('[data-theme-name=nord]').getAttribute('aria-pressed'), 'true')
})

await test('old addresses lead to pages', site, async () => {
  for (const line of readFileSync(join(root, 'site/content/moved.txt'), 'utf8').trim().split('\n')) {
    const from = line.split(' ')[0]!
    const { status, redirected } = await fetch(site + from)
    assert.ok(redirected && status == 200, `${from} gives ${status}`)
  }
})

await test('store: install, reload, use, uninstall', other + '/?tag=data-store', async (page, requests) => {
  const code = () => requests.filter((r) => r.endsWith('/x/text-case.js') || r.includes('/x/text-case.js?'))
  await open(page)
  await page.keyboard.type('extensions')
  await wait(page, 'Extensions')
  await page.keyboard.press('Enter')
  await page.locator('.c', { hasText: 'Extensions' }).waitFor()
  await page.waitForTimeout(150)
  await shot(page, 'store')
  await page.keyboard.type('change case')
  await page.waitForTimeout(100)
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => localStorage['qik:ext']?.includes('text-case'))
  await page.reload()
  await open(page)
  await page.keyboard.type('change case')
  await wait(page, 'Change Case')
  assert.equal(code().length, 0, 'code came before it was needed')
  await page.keyboard.press('Enter')
  await page.locator('.c').first().waitFor()
  await page.keyboard.type('two words')
  await wait(page, 'twoWords')
  assert.equal(code().length, 1)
  await page.keyboard.press('Escape')
  await search(page).fill('extensions')
  await page.keyboard.press('Enter')
  await page.locator('.c', { hasText: 'Extensions' }).waitFor()
  await search(page).fill('change case')
  await page.waitForTimeout(100)
  await page.keyboard.press('Control+.')
  await page.locator('.a').waitFor()
  await page.keyboard.type('uninstall')
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => !localStorage['qik:ext']?.includes('text-case'))
})

await test('install link: asks first', other + '/?tag=data-store#qik+uuid,text-case', async (page) => {
  await page.locator('dialog.q').waitFor()
  await page.waitForTimeout(200)
  await shot(page, 'install-link')
  assert.equal(await page.evaluate(() => localStorage['qik:ext']), undefined)
  await page.keyboard.press('Enter')
  await page.waitForTimeout(100)
  assert.equal(await page.evaluate(() => localStorage['qik:ext']), undefined)
  await page.evaluate(() => { location.hash = '#qik+uuid,text-case' })
  await page.locator('dialog.q button').last().waitFor()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => /uuid/.test(localStorage['qik:ext']) && /text-case/.test(localStorage['qik:ext']))
})

await test('install link: nothing without data-store', other + '/#qik+uuid', async (page) => {
  await page.waitForTimeout(500)
  assert.equal(await page.locator('dialog.q').count(), 0)
  assert.equal(await page.evaluate(() => localStorage.length), 0)
})

await test('chat through the server handler', other + '/?tag=data-ai=/ai', async (page) => {
  await open(page)
  await page.keyboard.type('hi there')
  await page.keyboard.press('Tab')
  await page.locator('strong', { hasText: 'from the server' }).waitFor()
  await page.locator('p', { hasText: 'You said: hi there' }).waitFor()
  await page.waitForTimeout(150)
  await shot(page, 'chat')
  // The model runs a command of the page.
  await page.keyboard.type('make me an invoice')
  await page.keyboard.press('Enter')
  await page.locator('p', { hasText: 'You said: Done.' }).waitFor()
  assert.equal(await page.title(), 'made')
  await page.waitForTimeout(100)
  await shot(page, 'chat-tool')
})

await test('hostile page styles', other + '/?hostile', async (page) => {
  await open(page)
  await page.waitForTimeout(200)
  await shot(page, 'hostile')
  const box = (await page.locator('dialog.d').boundingBox())!
  assert.equal(box.width, 640)
  assert.equal(await page.locator('.r').first().evaluate((el) => getComputedStyle(el).fontSize), '15px')
})

await test('strict policy, without WebAssembly', other + '/?strict&tag=data-use=uuid', async (page) => {
  await open(page)
  await page.keyboard.type('bilng')
  await wait(page, 'Billing')
  await search(page).fill('generate uuid')
  await wait(page, 'Generate UUID')
})

await test('320 px wide', site, async (page) => {
  for (const path of ['/', '/docs', '/extensions', '/extensions/uuid', '/themes']) {
    await page.goto(site + path)
    await page.waitForTimeout(300)
    assert.ok((await overflow(page)) <= 0, `${path} is ${await overflow(page)} px too wide`)
    await shot(page, 'narrow' + path.replaceAll('/', '-'))
  }
  // An effect reaches past the bar, but not past the window.
  await page.locator('[data-theme-name=blood]').click()
  await page.locator('#bar').scrollIntoViewIfNeeded()
  await page.waitForTimeout(500)
  assert.ok((await overflow(page)) <= 0, `blood is ${await overflow(page)} px too wide`)
  await page.locator('.find').click()
  await search(page).waitFor()
  await page.waitForTimeout(250)
  await shot(page, 'narrow-open')
}, { viewport: { width: 320, height: 640 } })

const { defaultBrowserType, ...phone } = devices['iPhone 14']!
// Only Chrome can send touches.
if (chrome) await test('touch: launcher, tap, long press', other + '/?tag=data-launcher=touch', async (page) => {
  await page.locator('.n').tap()
  await search(page).waitFor()
  await page.waitForTimeout(250)
  const box = (await page.locator('.r').first().boundingBox())!
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + 40, y: box.y + 20 }] })
  await page.waitForTimeout(650)
  await shot(page, 'touch-held')
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.locator('.a').waitFor()
  await shot(page, 'touch-actions')
  await page.keyboard.press('Escape')
  await page.locator('.r', { hasText: 'Make an invoice' }).tap()
  await page.waitForFunction(() => document.title == 'made')
}, phone)

await test('dark, reduced motion, forced colors', site, async (page) => {
  await page.locator('#bar .r').first().waitFor()
  await shot(page, 'landing-dark')
  await page.emulateMedia({ forcedColors: 'active' })
  await page.waitForTimeout(100)
  await shot(page, 'forced-colors')
  assert.equal(await page.locator('#bar .r').first().evaluate((el) => getComputedStyle(el).animationName), 'none')
}, { colorScheme: 'dark', reducedMotion: 'reduce' })

await browser.close()
server.kill()
guest.close()
console.log(failed ? `\n${failed} failed` : '\nall passed')
process.exit(failed ? 1 : 0)
