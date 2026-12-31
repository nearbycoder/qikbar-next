/**
 * Drives real Chrome, or BROWSER=firefox or webkit, against `dist` or $DIST. `bun test/browser/run.ts [name]`; screenshots go to $SHOTS.
 * $CHROME, $FIREFOX and $WEBKIT name another executable.
 */
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, devices, firefox, webkit, type BrowserContextOptions, type Page } from 'playwright-core'

const here = dirname(fileURLToPath(import.meta.url))
const shots = process.env.SHOTS || join(tmpdir(), 'qikbar-shots')
mkdirSync(shots, { recursive: true })

const types: Record<string, string> = { '.html': 'text/html;charset=utf-8', '.js': 'text/javascript;charset=utf-8', '.css': 'text/css', '.json': 'application/json' }
const strict = "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'"
const server = createServer((req, res) => {
  const { pathname, searchParams } = new URL(req.url!, 'http://x')
  const file = pathname.startsWith('/dist/') ? join(process.env.DIST || join(here, '../../dist'), pathname.slice(6)) : join(here, pathname == '/' || !extname(pathname) ? 'page.html' : pathname)
  try {
    let body = readFileSync(file, 'utf8')
    if (searchParams.has('tag')) body = body.replace(/<script type.*/, `<script src="/dist/q.js" ${searchParams.get('tag')}></script>`)
    if (searchParams.has('plain')) body = body.replace(/<link.*hostile.*/, '')
    res.writeHead(200, { 'content-type': types[extname(file)]!, ...(searchParams.has('csp') && { 'content-security-policy': strict }) }).end(body)
  } catch {
    res.writeHead(404).end()
  }
}).listen(0)
const base = `http://localhost:${(server.address() as any).port}`

const { BROWSER = 'chrome', CHROME = '/usr/bin/google-chrome-stable', FIREFOX, WEBKIT } = process.env
const chrome = BROWSER == 'chrome'
const browser = await (chrome ? chromium.launch({ executablePath: CHROME })
  : BROWSER == 'webkit' ? webkit.launch({ executablePath: WEBKIT })
  : firefox.launch({ executablePath: FIREFOX, firefoxUserPrefs: { 'dom.events.testing.asyncClipboard': true } }))
const tests: [string, string, BrowserContextOptions, (page: Page) => Promise<void>][] = []
const test = (name: string, run: (page: Page) => Promise<void>, path = '/', options: BrowserContextOptions = {}) => tests.push([name, path, options, run])

/** The bar as the page sees it. Playwright's locators go through open shadow roots. */
const search = (page: Page) => page.locator('header > input')
const rows = (page: Page) => page.locator('.f:not([hidden]) .r .t').allTextContents()
const selected = (page: Page) => page.locator('.f:not([hidden]) .r[aria-selected=true] .t').textContent()
const isOpen = (page: Page) => page.evaluate('bar.isOpen')
const log = (page: Page, type: string) => page.evaluate((type) => (window as any).log.filter((e: any) => e.type == type), type) as Promise<any[]>
// WebKit takes a screenshot by adding a style sheet, which a strict policy refuses and reports.
const shot = async (page: Page, name: string) => { BROWSER == 'webkit' && page.url().includes('csp') || await page.screenshot({ path: join(shots, `${name}.png`) }) }
const open = async (page: Page) => {
  await page.keyboard.press('Control+k')
  await search(page).waitFor()
  await page.waitForTimeout(150)
}
const pick = async (page: Page, title: string) => {
  await search(page).fill(title)
  await page.keyboard.press('Enter')
  await page.waitForTimeout(100)
}

test('opens, closes and restores focus', async (page) => {
  await page.locator('#field').focus()
  await open(page)
  assert.equal(await isOpen(page), true)
  await shot(page, 'light')
  await page.keyboard.press('Escape')
  assert.equal(await isOpen(page), false)
  assert.equal(await page.evaluate('document.activeElement.id'), 'field')
  await page.locator('#opener').click()
  await search(page).waitFor()
  await page.mouse.click(5, 5)
  assert.equal(await isOpen(page), false)
  assert.equal(await page.evaluate('document.documentElement.style.overflow'), '')
  assert.deepEqual((await log(page, 'open')).length, 2)
}, '/?plain')

test('typing in a field never completes a shortcut later', async (page) => {
  await page.evaluate(`hits = 0; bar.set({ items: [{ title: 'Copy', shortcut: 'c p', run() { hits++ } }] })`)
  await page.locator('#field').focus()
  await page.keyboard.type('tcp')
  await page.keyboard.press('Shift')
  await page.waitForTimeout(100)
  assert.equal(await page.evaluate('hits'), 0)
  await page.evaluate('document.activeElement.blur()')
  await page.keyboard.type('cp')
  await page.waitForTimeout(100)
  assert.equal(await page.evaluate('hits'), 1)
}, '/?plain')

test('opening moves nothing on the page', async (page) => {
  const left = () => page.evaluate(`document.querySelector('#opener').getBoundingClientRect().left + innerWidth - document.documentElement.clientWidth`)
  const before = await page.evaluate(`document.querySelector('nav').getBoundingClientRect().width`)
  await left()
  await open(page)
  assert.equal(await page.evaluate(`document.querySelector('nav').getBoundingClientRect().width`), before)
}, '/?plain')

test('types, moves and runs', async (page) => {
  await open(page)
  await page.keyboard.type('inv')
  assert.equal(await selected(page), 'Invite teammate')
  assert.ok((await page.locator('.r[aria-selected=true] b').allTextContents()).join('') == 'Inv')
  await shot(page, 'typed')
  await page.keyboard.press('ArrowDown')
  assert.equal(await selected(page), 'Create invoice')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Enter')
  assert.equal((await log(page, 'invite')).length, 1)
  assert.equal(await isOpen(page), false)
  await open(page)
  assert.equal(await page.locator('.h').first().textContent(), 'Recent')
  assert.equal(await selected(page), 'Invite teammate')
}, '/?plain')

test('shortcuts work while closed, and not while typing', async (page) => {
  await page.waitForFunction(() => (window as any).bar.root)
  await page.locator('#field').focus()
  await page.keyboard.type('ci')
  assert.equal((await log(page, 'run')).length, 0)
  await page.locator('#field').blur()
  await page.keyboard.type('ci')
  await page.locator('.o[popover]').waitFor()
  assert.equal((await log(page, 'run'))[0].via, 'shortcut')
  await page.locator('.o[popover]').waitFor()
  await shot(page, 'toast')
  await page.keyboard.press('Control+Shift+I')
  assert.equal((await log(page, 'invite')).length, 1)
}, '/?plain')

test('hostile page styles stay out', async (page) => {
  await open(page)
  await shot(page, 'hostile')
  const style = await page.locator('.r').first().evaluate((el) => {
    const { backgroundColor, fontSize, borderTopWidth, opacity } = getComputedStyle(el)
    return { backgroundColor, fontSize, borderTopWidth, opacity }
  })
  assert.deepEqual(style, { backgroundColor: 'rgb(200, 20, 47)', fontSize: '15px', borderTopWidth: '0px', opacity: '1' })
  const box = (await page.locator('dialog.d').boundingBox())!
  assert.equal(box.width, 640)
  assert.equal(await page.locator('header').evaluate((el) => el.getBoundingClientRect().height), 56)
  assert.equal(await page.locator('.r').first().evaluate((el) => el.getBoundingClientRect().height), 40)
})

test('actions panel', async (page) => {
  await open(page)
  await page.keyboard.press('Control+.')
  await page.locator('.a').waitFor()
  await shot(page, 'actions')
  await page.keyboard.type('pin')
  await page.keyboard.press('Enter')
  assert.equal(await page.locator('.a').count(), 0)
  assert.equal(await page.locator('.h').first().textContent(), 'Pinned')
  assert.equal(await isOpen(page), true)
  await page.locator('.r', { hasText: 'Billing settings' }).click({ button: 'right' })
  assert.equal(await page.locator('.a .r .t').first().textContent(), 'Open')
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('.a').count(), 0)
  assert.equal(await page.evaluate('bar.root.activeElement.tagName'), 'INPUT')
  await page.keyboard.press('Escape')
  assert.equal(await isOpen(page), false)
}, '/?plain')

test('alias', async (page) => {
  await open(page)
  await search(page).fill('members')
  await page.keyboard.press('Control+.')
  await page.keyboard.type('alias')
  await page.keyboard.press('Enter')
  await page.locator('.f form input').waitFor()
  await shot(page, 'form-alias')
  await page.keyboard.type('zz')
  await page.keyboard.press('Enter')
  await search(page).fill('zz')
  assert.equal(await selected(page), 'Members')
}, '/?plain')

test('arguments', async (page) => {
  await open(page)
  await pick(page, 'Refund')
  await page.locator('.v input').waitFor()
  await page.keyboard.type('pay_1')
  await shot(page, 'args')
  await page.keyboard.press('Enter')
  await page.waitForTimeout(50)
  assert.deepEqual((await log(page, 'refund'))[0].args, { id: 'pay_1', reason: 'Duplicate' })
  assert.equal(await isOpen(page), false)
  await open(page)
  await pick(page, 'Refund')
  await page.keyboard.press('Escape')
  assert.equal(await isOpen(page), true)
  await search(page).waitFor()
}, '/?plain')

test('50k rows', async (page) => {
  await page.evaluate(`make({ items: Array.from({ length: 50000 }, (_, i) => ({ id: 'r' + i, title: 'Record ' + i, subtitle: 'row', icon: 'file' })) })`)
  await page.waitForFunction(() => (window as any).bar.root)
  await open(page)
  assert.ok(await page.locator('.r').count() < 40)
  await page.keyboard.press('ArrowUp')
  assert.equal(await selected(page), 'Record 49999')
  assert.ok(await page.locator('.r[aria-selected=true]').isVisible())
  await page.keyboard.press('ArrowDown')
  assert.equal(await selected(page), 'Record 0')
  await page.locator('.l').evaluate((el) => { el.scrollTop = 1e6 })
  await page.waitForTimeout(100)
  assert.ok((await rows(page)).includes('Record 25005'))
  await shot(page, 'virtual')
  const times = await page.evaluate(async () => {
    const input = (window as any).bar.root.querySelector('header input')
    const box = (window as any).bar.root.querySelector('.l')
    const time = (run: () => void) => {
      const start = performance.now()
      run()
      box.offsetHeight
      return performance.now() - start
    }
    const type: number[] = []
    for (const q of ['r', 're', 'rec', 'reco', '4', '49', '499', 'record 123', 'xyz', 'r'])
      type.push(time(() => { input.value = q; input.dispatchEvent(new Event('input')) }))
    input.value = ''
    input.dispatchEvent(new Event('input'))
    const scroll: number[] = []
    for (let i = 0; i < 60; i++) {
      box.scrollTop = i * 5000
      scroll.push(time(() => box.dispatchEvent(new Event('scroll'))))
    }
    const mid = (a: number[]) => +a.sort((x, y) => x - y)[a.length >> 1]!.toFixed(2)
    return { type: mid(type), typeMax: +Math.max(...type).toFixed(2), scroll: mid(scroll), scrollMax: +Math.max(...scroll).toFixed(2) }
  })
  console.log('  50k rows, ms with layout:', JSON.stringify(times))
}, '/?plain')

test('multi-select, bulk action, toast and undo', async (page) => {
  await open(page)
  await pick(page, 'Members')
  await page.keyboard.press('Shift+ArrowDown')
  await page.keyboard.press('Shift+ArrowDown')
  assert.equal(await page.locator('.r[aria-checked=true]').count(), 3)
  await shot(page, 'marked')
  await page.keyboard.press('Enter')
  assert.deepEqual((await log(page, 'removed'))[0].titles, ['Ada Lovelace', 'Grace Hopper', 'Alan Turing'])
  assert.equal(await page.locator('footer .o').count(), 1)
  await shot(page, 'undo')
  await page.keyboard.press('Control+z')
  assert.equal((await log(page, 'undone')).length, 1)
  assert.equal(await page.locator('.o').count(), 0)
  await page.keyboard.press('Backspace')
  assert.equal(await page.locator('.c').first().isVisible(), false)
}, '/?plain')

test('confirm', async (page) => {
  await open(page)
  await pick(page, 'Delete workspace')
  await page.locator('dialog.q').waitFor()
  await shot(page, 'confirm')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(50)
  assert.equal((await log(page, 'confirmed'))[0].yes, false)
  assert.equal(await isOpen(page), true)
  // Something dangerous takes more than Enter twice.
  await page.keyboard.press('Enter')
  await page.locator('dialog.q').waitFor()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(50)
  assert.equal((await log(page, 'confirmed'))[1].yes, false)
  await page.keyboard.press('Enter')
  await page.locator('dialog.q button', { hasText: 'Delete' }).click()
  await page.waitForTimeout(50)
  assert.equal((await log(page, 'confirmed'))[2].yes, true)
}, '/?plain')

test('views', async (page) => {
  await open(page)
  await pick(page, 'Release')
  await page.waitForTimeout(150)
  await shot(page, 'detail')
  await page.keyboard.press('Escape')
  await pick(page, 'Rockets')
  await page.waitForTimeout(100)
  await page.keyboard.press('ArrowDown')
  await page.waitForTimeout(100)
  assert.match((await page.locator('.p').textContent())!, /Falcon 9/)
  await shot(page, 'split')
  await page.keyboard.press('Escape')
  await pick(page, 'Icons')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowRight')
  assert.equal(await selected(page), 'file')
  await shot(page, 'grid')
  await page.keyboard.press('Escape')
  await pick(page, 'New project')
  await page.waitForTimeout(100)
  await shot(page, 'form')
  await page.keyboard.type('Apollo')
  await page.locator('select').selectOption('App')
  await page.locator('.form input').first().focus()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(100)
  assert.equal((await log(page, 'project'))[0]?.values.name, 'Apollo')
}, '/?plain')

test('stale results never win', async (page) => {
  await open(page)
  await pick(page, 'Slow')
  await page.keyboard.type('a')
  await page.waitForTimeout(60)
  await page.keyboard.type('b')
  await page.waitForTimeout(400)
  assert.deepEqual(await rows(page), ['first ab', 'second ab'])
}, '/?plain')

test('errors show, markup does not', async (page) => {
  await open(page)
  await pick(page, 'Broken')
  assert.equal(await page.locator('footer .o').textContent(), 'It broke')
  await shot(page, 'error')
  await search(page).fill('<img')
  assert.equal(await selected(page), '<img src=x onerror=alert(1)>')
  assert.equal(await page.locator('.t img').count(), 0)
  await search(page).fill('qwertyuiop')
  await shot(page, 'empty')
}, '/?plain')

test('inline', async (page) => {
  await page.evaluate(`make({ items, inline: '#inline' })`)
  await page.locator('#inline .r').first().waitFor()
  assert.equal(await page.evaluate('document.activeElement == document.body'), true)
  await shot(page, 'inline')
  await search(page).click()
  await page.keyboard.type('member')
  await page.keyboard.press('Enter')
  await page.waitForTimeout(50)
  assert.equal(await selected(page), 'Ada Lovelace')
}, '/?plain')

test('an opener focuses the inline bar', async (page) => {
  await page.evaluate(`make({ items, inline: '#inline' })`)
  await page.locator('#inline .r').first().waitFor()
  await page.locator('#opener').click()
  await page.waitForTimeout(50)
  await page.keyboard.type('member')
  assert.equal(await selected(page), 'Members')
}, '/?plain')

test('an install link does nothing without the store', async (page) => {
  await page.evaluate(`location.hash = '#qik+text-case'`)
  await page.evaluate(`make({ items, registry: '/dist/x' })`)
  await page.waitForTimeout(400)
  assert.equal(await page.locator('dialog.q').count(), 0)
  assert.equal(await page.evaluate('location.hash'), '#qik+text-case')
}, '/?plain')

test('strict CSP', async (page) => {
  await page.waitForFunction(() => (window as any).bar.root)
  await open(page)
  await page.keyboard.type('inv')
  await page.waitForTimeout(100)
  assert.equal(await selected(page), 'Invite teammate')
  await pick(page, 'Release')
  await page.waitForTimeout(100)
  await page.keyboard.press('Escape')
  await pick(page, 'New project')
  await shot(page, 'csp')
}, '/?plain&csp')

test('keys typed while the interface loads', async (page) => {
  // WebKit reports what a page was still loading when it is left.
  await page.waitForLoadState('networkidle')
  await page.route('**/dist/{q,c}/**', async (route) => { await new Promise((done) => setTimeout(done, 300)); await route.continue() })
  await page.goto(`${base}/?plain&slow`)
  await page.locator('#field').focus()
  await page.keyboard.press('Control+k')
  await page.keyboard.type('invx')
  await page.keyboard.press('Backspace')
  await page.keyboard.press('Control+k')
  await search(page).waitFor()
  await page.keyboard.type('ite')
  assert.equal(await search(page).inputValue(), 'invite')
  assert.equal(await selected(page), 'Invite teammate')
  assert.equal(await page.locator('#field').inputValue(), '')
}, '/?plain')

test('typing on the page after closing stays there', async (page) => {
  for (const form of [false, true]) {
    await open(page)
    if (form) await pick(page, 'New project')
    await page.keyboard.press('Escape')
    await page.evaluate('bar.close()')
    await page.keyboard.type('pin')
    await open(page)
    await page.keyboard.type('invite')
    assert.equal(await search(page).inputValue(), 'invite')
    await page.evaluate('bar.close()')
  }
}, '/?plain')

test('the page swaps its body', async (page) => {
  await page.evaluate(`make({ items, launcher: true })`)
  await open(page)
  await page.evaluate(() => document.documentElement.replaceChild(document.createElement('body'), document.body))
  await page.waitForTimeout(50)
  assert.equal(await isOpen(page), false)
  assert.equal(await page.evaluate('document.documentElement.style.overflow'), '')
  await page.locator('.n').click()
  await page.keyboard.type('invite')
  assert.equal(await selected(page), 'Invite teammate')
}, '/?plain')

test('text can be read in every theme', async (page) => {
  await page.evaluate(`window.items = [{ title: 'Alpha', subtitle: 'sub', hint: 'hint', icon: 'home', shortcut: 'g a', run() {}, actions: [{ title: 'Remove', danger: true, icon: 'trash', run() {} }] }, { title: 'Beta', subtitle: 'sub', hint: 'hint', run() {} }]`)
  const low: any[] = []
  for (const theme of ['crimson', 'marker', 'ink', 'nord', 'dracula', 'catppuccin', 'tokyo-night', 'rose-pine', 'gruvbox', 'solarized', 'github', 'forest', 'ocean', 'ember', 'paper']) {
    for (const mode of ['light', 'dark']) {
      await page.evaluate(`make({ items, theme: '${theme}', mode: '${mode}' })`)
      await page.waitForFunction(() => (window as any).bar.root)
      await open(page)
      for (const scene of ['list', 'actions']) {
        if (scene == 'actions') await page.keyboard.press('Control+.')
        await page.waitForTimeout(150)
        low.push(...await page.evaluate((scene) => {
          const canvas = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true })!
          /** A colour over what is behind it, as the eye gets it. */
          const over = (color: string, under: number[]) => {
            canvas.clearRect(0, 0, 1, 1)
            canvas.fillStyle = color
            canvas.fillRect(0, 0, 1, 1)
            const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data
            return [r!, g!, b!].map((v, i) => (v * a! + under[i]! * (255 - a!)) / 255)
          }
          const behind = (el: Element | null): number[] => el ? over(getComputedStyle(el).backgroundColor, behind(el.parentElement)) : [255, 255, 255]
          const light = (rgb: number[]) => rgb.map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i]!, 0)
          return [...(window as any).bar.root.querySelectorAll('dialog *') as Iterable<HTMLElement>].flatMap((el) => {
            const field = el.matches('input')
            if (!el.checkVisibility() || !(field || [...el.childNodes].some((n) => n.nodeType == 3 && n.nodeValue!.trim()))) return []
            const under = behind(el)
            const [a, b] = [light(over(getComputedStyle(el, field ? '::placeholder' : null).color, under)), light(under)].sort((x, y) => y - x)
            const ratio = (a! + 0.05) / (b! + 0.05)
            return ratio < 4.5 ? [`${scene}: ${el.tagName} ${el.className} ${el.textContent} ${ratio.toFixed(2)}`] : []
          })
        }, scene).then((found) => found.map((text) => `${theme} ${mode} ${text}`)))
      }
      await page.evaluate('bar.close()')
    }
  }
  assert.deepEqual(low, [])
}, '/?plain')

test('the automatic theme looks like the page', async (page) => {
  /** Colours as numbers from 0 to 255, however the page writes them. */
  const looks = async (css: string, html = '') => {
    await page.evaluate(([css, html]) => {
      document.querySelector('#look')?.remove()
      document.querySelector('#extra')?.remove()
      document.head.insertAdjacentHTML('beforeend', `<style id="look">${css}</style>`)
      document.body.insertAdjacentHTML('beforeend', `<div id="extra">${html}</div>`)
      ;(window as any).make({ theme: 'auto', items: [{ title: 'One', run() {} }, { title: 'Two', run() {} }] })
    }, [css, html] as const)
    await open(page)
    const found = await page.evaluate(() => {
      const root = (window as any).bar.root as ShadowRoot
      const paint = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
      const rgb = (color: string) => { paint.clearRect(0, 0, 1, 1); paint.fillStyle = color; paint.fillRect(0, 0, 1, 1); return [...paint.getImageData(0, 0, 1, 1).data].slice(0, 3) }
      const bar = getComputedStyle(root.querySelector('dialog')!)
      const row = getComputedStyle(root.querySelector('.r[aria-selected=true]')!)
      return { bg: rgb(bar.backgroundColor), fg: rgb(bar.color), accent: rgb(row.backgroundColor), on: rgb(row.color), font: bar.fontFamily, radius: bar.borderTopLeftRadius, small: getComputedStyle(root.querySelector('footer button')!).borderTopLeftRadius, scheme: bar.colorScheme }
    })
    await page.keyboard.press('Escape')
    return found
  }
  const near = (a: number[], b: number[]) => assert.ok(a.every((n, i) => Math.abs(n - b[i]!) < 4), `${a} is not ${b}`)

  // Tokens, as in Tailwind 4 with shadcn/ui, on a page that is dark without saying so.
  let it = await looks(':root{--primary:oklch(0.7 0.15 160);--radius:.625rem}body{background:oklch(0.15 0.01 260);color:#eee;font-family:Georgia,serif}')
  near(it.bg, [10, 12, 16]); near(it.fg, [238, 238, 238]); near(it.accent, [35, 186, 125]); near(it.on, [10, 10, 10])
  assert.deepEqual([it.font, it.radius, it.small, it.scheme], ['Georgia, serif', '10px', '6px', 'dark'])
  await shot(page, 'auto-dark')
  // The older notation, and a colour that the page sets for the bar itself.
  it = await looks(':root{--primary:222 80% 40%;--qik-bg:#fffbe6}body{background:#fff;color:#222}')
  near(it.accent, [20, 68, 184]); near(it.bg, [255, 251, 230]); assert.equal(it.scheme, 'light')
  // No tokens: the main button. A pill does not make the bar round.
  it = await looks('body{background:#faf7f2;color:#201a12}.cta{background:#7a2ff2;color:#fff;border:0;border-radius:99px}', '<button>Plain</button><a class="btn cta" href="#">Start</a>')
  near(it.accent, [122, 47, 242]); near(it.bg, [250, 247, 242])
  // A plain page keeps the bar plain and readable.
  it = await looks('')
  assert.notDeepEqual(it.bg, it.fg)
  assert.notDeepEqual(it.accent, it.on)
  // It follows when the page turns dark.
  await looks('body{background:#fff;color:#111}.dark body{background:#101418;color:#eee}')
  await page.evaluate(() => document.documentElement.classList.add('dark'))
  await open(page)
  assert.equal(await page.locator('dialog').evaluate((el) => getComputedStyle(el).backgroundColor), 'rgb(16, 20, 24)')
}, '/?plain')

test('every colour and corner can be set', async (page) => {
  await page.addStyleTag({ content: ':root{--qik-accent:#0a7f5a;--qik-on-accent:#fefefe;--qik-bg:#fafafa;--qik-fg:#101010;--qik-danger:#7a00a8;--qik-radius:10px;--qik-font:Georgia;--qik-width:500px}' })
  await page.evaluate(() => (window as any).make({ items: [{ title: 'Go', run: (ctx: any) => { ctx.confirm({ title: 'Sure?', yes: 'Delete', danger: true }) } }] }))
  await open(page)
  const style = (selector: string, name: string) => page.locator(selector).first().evaluate((el, name) => getComputedStyle(el).getPropertyValue(name), name)
  assert.deepEqual([await style('.d', 'background-color'), await style('.d', 'color'), await style('.d', 'border-top-left-radius'), await style('.d', 'width'), await style('.d', 'font-family')],
    ['rgb(250, 250, 250)', 'rgb(16, 16, 16)', '10px', '500px', 'Georgia'])
  assert.deepEqual([await style('.r', 'background-color'), await style('.r', 'color')], ['rgb(10, 127, 90)', 'rgb(254, 254, 254)'])
  await page.keyboard.press('Enter')
  await page.locator('.q').waitFor()
  assert.equal(await style('.q .bad', 'background-color'), 'rgb(122, 0, 168)')
  assert.equal(await style('.q .bad', 'border-top-left-radius'), '6px')
}, '/?plain')

test('markup in the page is never run', async (page) => {
  await page.evaluate(() => {
    document.body.insertAdjacentHTML('beforeend', '<span data-qikbar="Zebra" data-qikbar-icon="&lt;svg&gt;&lt;image href=x onerror=&quot;window.hacked = 1&quot;&gt;&lt;/svg&gt;">x</span>')
    ;(window as any).make({ index: true })
  })
  await open(page)
  await page.keyboard.type('zebra')
  await page.locator('.r', { hasText: 'Zebra' }).waitFor()
  await page.waitForTimeout(200)
  assert.equal(await page.evaluate('window.hacked'), undefined)
  assert.equal(await page.locator('.r image').count(), 0)
}, '/?plain')

/** Whether the browser can draw shaders here. */
const webgl = (page: Page) => page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))
const effect = (page: Page) => page.evaluate(() => ({ on: (window as any).bar.root.querySelector('dialog').classList.contains('fx'), canvases: (window as any).bar.root.querySelectorAll('canvas').length }))

test('text can be read on every shader', async (page) => {
  if (!await webgl(page)) return
  for (const theme of ['blood', 'chrome', 'glass']) for (const mode of ['light', 'dark']) for (const behind of ['#fff', '#000']) {
    await page.evaluate(([theme, mode, behind]) => {
      document.body.innerHTML = ''
      document.documentElement.style.background = behind!
      ;(window as any).make({ theme, mode, css: '.d{--hide:0}header>*,footer>*,.l>div>*>*,.h{opacity:0}header,footer{border-color:#0000!important}', items: Array.from({ length: 6 }, (_, i) => ({ title: 'Row ' + i, run() {} })) })
    }, [theme, mode, behind])
    await open(page)
    await page.waitForFunction('bar.root.querySelector(".fx")')
    const at = await page.evaluate(() => {
      const root = (window as any).bar.root as ShadowRoot
      const box = (el: Element) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height } }
      const probe = root.querySelector('dialog')!.appendChild(document.createElement('i'))
      const color = (value: string) => { probe.style.color = value; return getComputedStyle(probe).color.match(/[\d.]+/g)!.slice(0, 3).map(Number) }
      return { row: box(root.querySelector('.r[aria-selected=true]')!), plain: box(root.querySelectorAll('.r')[3]!), head: box(root.querySelector('header > input')!), foot: box(root.querySelector('footer')!), fg: color('var(--f)'), on: color('var(--o)') }
    })
    for (let frame = 0; frame < 3; frame++) {
      await page.waitForTimeout(250)
      for (const [name, ink, share] of [['row', at.on, 1], ['plain', at.fg, 0.72], ['head', at.fg, 0.72], ['foot', at.fg, 0.72]] as const) {
        const r = at[name]
        // Where the letters are.
        const clip = { x: r.x + 14, y: r.y + r.height / 2 - 8, width: r.width - 28, height: 16 }
        const png = (await page.screenshot({ clip })).toString('base64')
        const worst = await page.evaluate(async ([png, ink, share]) => {
          const image = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob())
          const c = new OffscreenCanvas(image.width, image.height).getContext('2d')!
          c.drawImage(image, 0, 0)
          const { data } = c.getImageData(0, 0, image.width, image.height)
          const light = (rgb: number[]) => rgb.map((n) => (n / 255 <= 0.04045 ? n / 255 / 12.92 : ((n / 255 + 0.055) / 1.055) ** 2.4)).reduce((sum, n, i) => sum + n * [0.2126, 0.7152, 0.0722][i]!, 0)
          let worst = 99
          for (let i = 0; i < data.length; i += 4 * 7) {
            const ground = [data[i]!, data[i + 1]!, data[i + 2]!]
            const [a, b] = [light(ground), light((ink as number[]).map((n, k) => n * (share as number) + ground[k]! * (1 - (share as number))))]
            worst = Math.min(worst, (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05))
          }
          return worst
        }, [png, ink, share] as const)
        assert.ok(worst >= 4.5, `${theme}, ${mode}, on ${behind}: ${name} has a contrast of ${worst.toFixed(2)}`)
      }
    }
    await page.keyboard.press('Escape')
  }
}, '/?plain')

test('shaders start, change, stop and fail politely', async (page) => {
  if (!await webgl(page)) return
  await page.evaluate(() => {
    const w = window as any
    w.frames_ = 0
    const draw = WebGL2RenderingContext.prototype.drawArrays
    WebGL2RenderingContext.prototype.drawArrays = function (...args) {
      w.frames_++
      if (w.bar.isOpen && !w.bar.root.querySelector('.l').clientHeight) w.squashed = true
      return draw.apply(this, args)
    }
  })
  const drawn = async () => { const from = await page.evaluate('frames_') as number; await page.waitForTimeout(300); return await page.evaluate('frames_') as number - from }
  assert.equal((await page.evaluate(`performance.getEntriesByType('resource').filter((r) => /shader/.test(r.name)).length`)), 0)
  await page.evaluate(() => (window as any).make({ theme: 'blood', items: [{ title: 'One', run() {} }, { title: 'Two', run() {} }] }))
  await page.waitForTimeout(200)
  assert.equal(await drawn(), 0, 'draws while closed')
  await open(page)
  await page.waitForTimeout(200)
  assert.deepEqual(await effect(page), { on: true, canvases: 1 })
  assert.ok(await drawn() > 2)
  // Clicks beside the bar go through the drips.
  await page.mouse.click(5, 5)
  assert.equal(await isOpen(page), false)
  assert.equal(await drawn(), 0, 'draws after closing')
  // The user's own, with a mistake first.
  await open(page)
  const errors = await page.evaluate(async () => {
    const seen: string[] = []
    ;(window as any).bar.on((e: any) => e.type == 'error' && seen.push(e.message))
    ;(window as any).bar.set({ theme: { shader: 'vec4 paint(vec2 p) {\n  return vec4(oops, 1);\n}' } })
    await new Promise((done) => setTimeout(done, 200))
    return seen
  })
  assert.match(errors[0]!, /^Shader, line 2.*oops/)
  assert.deepEqual(await effect(page), { on: false, canvases: 0 })
  await page.evaluate(() => (window as any).bar.set({ theme: { shader: 'vec4 paint(vec2 p) { return vec4(0, 1, 0, cover(bar(p))); }' } }))
  await page.waitForTimeout(200)
  assert.deepEqual(await effect(page), { on: true, canvases: 1 })
  assert.equal(await page.evaluate('window.squashed'), undefined, 'the canvas takes room from the list')
  // A graphics driver that restarts leaves the plain theme.
  await page.evaluate(() => (window as any).bar.root.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
  await page.waitForTimeout(200)
  assert.deepEqual(await effect(page), { on: false, canvases: 0 })
  await page.evaluate(() => (window as any).bar.set({ theme: 'glass' }))
  await page.waitForTimeout(200)
  assert.deepEqual(await effect(page), { on: true, canvases: 1 })
  await page.evaluate(() => (window as any).bar.set({ theme: 'nord' }))
  await page.waitForTimeout(100)
  assert.deepEqual(await effect(page), { on: false, canvases: 0 })
  // Reduced motion: one picture, and a new one when the selection moves.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.evaluate(() => (window as any).bar.set({ theme: 'chrome' }))
  await page.waitForTimeout(300)
  assert.equal(await drawn(), 0, 'moves although the user asked for less motion')
  const pictures = await page.evaluate('frames_') as number
  await page.keyboard.press('ArrowDown')
  await page.waitForTimeout(300)
  assert.equal(await page.evaluate('frames_') as number - pictures, 1)
  // Another height needs another picture too.
  await page.keyboard.type('two')
  await page.waitForTimeout(300)
  assert.ok(await page.evaluate('frames_') as number - pictures > 1)
}, '/?plain')

test('shaders clean up, and stay in their place', async (page) => {
  if (!await webgl(page)) return
  await page.evaluate(() => {
    const w = window as any
    w.live = 0
    const get = HTMLCanvasElement.prototype.getContext as any
    HTMLCanvasElement.prototype.getContext = function (this: any, kind: string, ...rest: any) {
      const gl = get.call(this, kind, ...rest)
      if (kind == 'webgl2' && gl && !this.seen) {
        this.seen = true
        w.live++
        const ext = gl.getExtension.bind(gl)
        gl.getExtension = (name: string) => { const e = ext(name); return name == 'WEBGL_lose_context' && e ? { loseContext() { w.live--; e.loseContext() } } : e }
      }
      return gl
    } as any
    w.errors = 0
    w.rows = [{ title: 'One', run() {} }, { title: 'Two', run() {} }]
  })
  const live = () => page.evaluate('live')
  // New items, as the bindings for React and others set them, don't start it again.
  await page.evaluate(() => (window as any).make({ theme: 'blood', items: (window as any).rows }))
  await open(page)
  await page.waitForTimeout(200)
  for (let i = 0; i < 3; i++) await page.evaluate(() => (window as any).bar.set({ items: [...(window as any).rows] }))
  await page.waitForTimeout(200)
  assert.equal(await live(), 1)
  // The line that shows loading stays inside.
  await page.evaluate(() => { (window as any).bar.root.querySelector('header').classList.add('w') })
  assert.ok(await page.locator('header').evaluate((el) => getComputedStyle(el).overflowX) == 'clip')
  await page.evaluate(() => (window as any).bar.destroy())
  await page.waitForTimeout(100)
  assert.equal(await live(), 0)
  // One with a mistake is tried once.
  await page.evaluate(() => {
    const w = window as any
    w.make({ theme: { shader: 'vec4 paint(vec2 p) {\n  return vec4(oops, 1);\n}' }, items: w.rows })
    w.bar.on((e: any) => e.type == 'error' && w.errors++)
  })
  for (let i = 0; i < 3; i++) { await open(page); await page.waitForTimeout(60); await page.evaluate('bar.close()') }
  assert.equal(await page.evaluate('errors'), 1)
  assert.equal(await live(), 0)
  // A comment at the end is fine.
  await page.evaluate(() => (window as any).bar.set({ theme: { shader: 'vec4 paint(vec2 p) { return vec4(0, 1, 0, cover(bar(p))); }\n// done' } }))
  await open(page)
  await page.waitForTimeout(150)
  assert.deepEqual(await effect(page), { on: true, canvases: 1 })
}, '/?plain')

test('shaders stay out of forced colours', async (page) => {
  await page.evaluate(() => (window as any).make({ theme: 'blood', items: [{ title: 'One', run() {} }] }))
  await open(page)
  await page.waitForTimeout(250)
  assert.deepEqual(await effect(page), { on: false, canvases: 0 })
}, '/?plain', { forcedColors: 'active' })

test('the selected cell of a grid can be seen on every shader', async (page) => {
  if (!await webgl(page)) return
  for (const theme of ['blood', 'chrome', 'glass']) {
    await page.evaluate((theme) => (window as any).make({ theme, mode: 'light', css: '.d{--hide:0}.l>div>*>*{opacity:0}', items: [] }), theme)
    await open(page)
    await page.evaluate(() => (window as any).bar.push({ grid: Array.from({ length: 8 }, (_, i) => ({ title: 'Cell ' + i, icon: 'file' })), columns: 4 }))
    await page.waitForTimeout(500)
    const mean = async (n: number) => {
      const box = (await page.locator('.f:not([hidden]) .r').nth(n).boundingBox())!
      const png = (await page.screenshot({ clip: { x: box.x + 10, y: box.y + 4, width: box.width - 20, height: box.height - 8 } })).toString('base64')
      return page.evaluate(async (png) => {
        const image = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob())
        const c = new OffscreenCanvas(image.width, image.height).getContext('2d')!
        c.drawImage(image, 0, 0)
        const { data } = c.getImageData(0, 0, image.width, image.height)
        return [0, 1, 2].map((k) => { let sum = 0; for (let i = k; i < data.length; i += 4) sum += data[i]!; return sum / (data.length / 4) })
      }, png)
    }
    await shot(page, `grid-${theme}`)
    const [on, beside, below] = [await mean(0), await mean(1), await mean(5)]
    const far = (a: number[], b: number[]) => Math.max(...a.map((n, i) => Math.abs(n - b[i]!)))
    assert.ok(far(on, beside) > 25, `${theme}: the cell beside looks selected too`)
    assert.ok(far(beside, below) < 25, `${theme}: cells that are not selected differ`)
    await page.keyboard.press('Escape'); await page.evaluate('bar.close()')
  }
}, '/?plain')

test('a shader without WebGL is a plain theme', async (page) => {
  await page.evaluate(() => { HTMLCanvasElement.prototype.getContext = (() => null) as any })
  await page.evaluate(() => (window as any).make({ theme: 'glass', mode: 'light', items: [{ title: 'One', run() {} }] }))
  await open(page)
  await page.waitForTimeout(200)
  assert.deepEqual(await effect(page), { on: false, canvases: 0 })
  assert.equal(await page.locator('.d').evaluate((el) => getComputedStyle(el).backgroundColor), 'rgb(255, 255, 255)')
}, '/?plain')

test('dark', async (page) => {
  await open(page)
  await shot(page, 'dark')
  await page.evaluate(`document.documentElement.dataset.theme = 'light'`)
  await page.waitForTimeout(50)
  assert.equal(await page.locator('dialog.d').evaluate((el) => getComputedStyle(el).backgroundColor), 'rgb(255, 255, 255)')
}, '/?plain', { colorScheme: 'dark' })

test('touch', async (page) => {
  await page.locator('#opener').tap()
  await search(page).waitFor()
  await page.waitForTimeout(150)
  await shot(page, 'touch')
  assert.equal(await page.locator('.r').first().evaluate((el) => el.getBoundingClientRect().height), 48)
  const box = (await page.locator('.r').first().boundingBox())!
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + 40, y: box.y + 20 }] })
  await page.waitForTimeout(600)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.waitForTimeout(100)
  assert.equal(await page.locator('.a').count(), 1)
  await shot(page, 'touch-actions')
}, '/?plain', { ...devices['iPhone 14'], defaultBrowserType: undefined } as BrowserContextOptions)

test('right to left', async (page) => {
  await page.evaluate(`document.documentElement.dir = 'rtl'`)
  await open(page)
  await shot(page, 'rtl')
}, '/?plain')

test('script tag', async (page) => {
  await page.waitForFunction(() => (window as any).qikbar)
  await page.evaluate('window.bar = qikbar')
  await open(page)
  assert.deepEqual(await rows(page), ['Billing', 'Team', 'Docs', 'Celebrate'])
  await shot(page, 'script-tag')
  await search(page).fill('plans')
  assert.equal(await selected(page), 'Plans and prices')
  await pick(page, 'Celebrate')
  assert.equal(await page.title(), 'yay')
}, '/?plain&csp&tag=launcher+accent="%234F46E5"')

test('calculator and sources', async (page) => {
  await page.evaluate(() => {
    const w = window as any
    w.make({ items: w.items, sources: [{ title: 'Orders', min: 2, wait: 20, search: async (q: string) => [{ title: `Order ${q}`, run: () => ({ detail: `# ${q}` }) }] }] })
  })
  await open(page)
  await search(page).fill('12*3')
  await page.locator('.r .t', { hasText: /^36$/ }).waitFor()
  assert.equal(await selected(page), '36')
  assert.ok((await rows(page)).includes('Order 12*3'))
  await shot(page, 'calc')
  await page.keyboard.press('Enter')
  await page.waitForTimeout(100)
  // WebKit doesn't let a script read the clipboard.
  await page.locator('#field').focus()
  await page.keyboard.press('Control+v')
  assert.equal(await page.locator('#field').inputValue(), '36')
  await open(page)
  await search(page).fill('zz9')
  await page.locator('.r').first().waitFor()
  assert.deepEqual(await rows(page), ['Order zz9'])
}, '/?plain')

test('links', async (page) => {
  await page.evaluate(() => {
    const w = window as any
    document.querySelector('nav a')!.addEventListener('click', (e) => { e.preventDefault(); w.log.push({ type: 'routed' }) })
    w.make({ navigate: undefined, index: true, items: [{ title: 'Evil', href: 'javascript:document.title="hacked"' }, { title: 'Evil two', href: ' JaVa\nScript:document.title="hacked"' }] })
  })
  await open(page)
  await pick(page, 'Billing')
  assert.equal((await log(page, 'routed')).length, 1)
  assert.equal(await isOpen(page), false)
  for (const title of ['Evil', 'Evil two']) {
    await open(page)
    await pick(page, title)
    assert.equal(await page.locator('footer .o').count(), 1)
    assert.equal(await page.title(), 'Acme')
    await page.evaluate('window.bar.close()')
  }
  await open(page)
  await pick(page, 'Plans and prices')
  assert.equal(await page.evaluate('location.hash'), '#plans')
}, '/?plain')

test('settings are asked for first', async (page) => {
  await page.evaluate(() => (window as any).make({ use: [{
    id: 'hook', title: 'Hook', prefs: [{ name: 'key', label: 'Key', type: 'password' }],
    items: [{ title: 'Send hook', run: (ctx: any) => { (window as any).log.push({ type: 'sent', key: ctx.prefs.key }) } }],
  }] }))
  await open(page)
  await pick(page, 'Send hook')
  await page.locator('.form input').waitFor()
  await shot(page, 'prefs')
  await page.keyboard.type('k1')
  await page.keyboard.press('Enter')
  await page.waitForTimeout(100)
  assert.deepEqual(await log(page, 'sent'), [{ type: 'sent', key: 'k1' }])
  assert.equal(await isOpen(page), false)
}, '/?plain')

test('extension store', async (page) => {
  const start = `make({ items, store: true, registry: '/dist/x' })`
  await page.evaluate(start)
  await open(page)
  await pick(page, 'Extensions')
  await page.locator('.f:not([hidden]) .r').first().waitFor()
  await page.waitForTimeout(200)
  await shot(page, 'store')
  await search(page).fill('change case')
  await page.keyboard.press('Enter')
  await page.locator('footer .o').waitFor()
  assert.equal((await log(page, 'install'))[0].id, 'text-case')
  await shot(page, 'store-installed')
  await page.goto(base + '/?plain')
  await page.evaluate(start)
  await open(page)
  await search(page).fill('change case')
  assert.equal(await selected(page), 'Change Case')
  await page.keyboard.press('Enter')
  await page.locator('.c').first().waitFor()
}, '/?plain')

test('install link', async (page) => {
  await page.evaluate(`location.hash = '#qik+text-case'`)
  await page.evaluate(`make({ items, store: true, registry: '/dist/x' })`)
  await page.locator('dialog.q').waitFor()
  await page.waitForTimeout(200)
  await shot(page, 'install-link')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await page.waitForTimeout(100)
  assert.equal((await log(page, 'install'))[0].id, 'text-case')
  assert.equal(await page.evaluate('location.hash'), '')
}, '/?plain')

test('chat', async (page) => {
  await page.evaluate(() => (window as any).make({ items: (window as any).items, ai: { name: 'Bot', provider: { id: 'test', async *stream() { yield { type: 'text', text: 'Hello **you**' } } } } }))
  await open(page)
  await page.keyboard.type('hi there')
  await page.keyboard.press('Tab')
  await page.locator('strong', { hasText: 'you' }).waitFor()
  await page.waitForTimeout(150)
  await shot(page, 'chat')
}, '/?plain')

test('launcher and destroy', async (page) => {
  await page.evaluate(`make({ items, launcher: true })`)
  await page.locator('.n').click()
  assert.equal(await isOpen(page), true)
  await page.keyboard.press('Escape')
  await shot(page, 'launcher')
  await page.evaluate('window.bar.destroy()')
  await page.keyboard.press('Control+k')
  assert.equal(await page.locator('qik-ui').count(), 0)
}, '/?plain')

test('themes and languages', async (page) => {
  await page.evaluate(`make({ items, theme: 'nord', lang: 'de', mode: 'dark' })`)
  await page.waitForFunction(() => (window as any).bar.root)
  await page.waitForTimeout(150)
  await open(page)
  await shot(page, 'theme')
  assert.notEqual(await search(page).getAttribute('placeholder'), 'Search or run a command')
}, '/?plain')

const only = process.argv[2]
let failed = 0
for (const [name, path, options, run] of tests) {
  // Only Chrome can send touches.
  if ((only && !name.includes(only)) || (!chrome && name == 'touch')) continue
  const context = await browser.newContext({ viewport: { width: 1000, height: 720 }, ...(chrome && { permissions: ['clipboard-read', 'clipboard-write'] }), ...options })
  const page = await context.newPage()
  page.setDefaultTimeout(3000)
  const problems: string[] = []
  page.on('pageerror', (e) => problems.push(e.stack || e.message))
  page.on('console', (m) => { if (m.type() == 'error' && !/^Error$|It broke|Something went wrong|Shader, line 2|WebAssembly|favicon|status of 404/.test(m.text())) problems.push(m.text()) })
  try {
    await page.goto(base + path)
    await run(page)
    assert.deepEqual(problems, [])
    console.log('ok   ' + name)
  } catch (error) {
    failed++
    await shot(page, 'failed-' + name.replace(/\W+/g, '-')).catch(() => {})
    console.log('FAIL ' + name + '\n' + (error as Error).message.split('\n').slice(0, 14).join('\n') + '\n' + problems.join('\n'))
  }
  await context.close()
}
await browser.close()
server.close()
console.log(failed ? `${failed} failed` : `all passed; screenshots in ${shots}`)
process.exit(failed ? 1 : 0)
