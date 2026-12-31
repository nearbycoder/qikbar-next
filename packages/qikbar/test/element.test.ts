// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest'
import { bars } from './fake-bar'

vi.mock('../src/index', () => import('./fake-bar'))

const tick = () => new Promise(r => setTimeout(r))
const show = (html: string) => {
  document.body.innerHTML = html
  return document.querySelector('qik-bar')!
}

afterEach(() => {
  document.body.innerHTML = ''
  expect(bars).toEqual([])
})

it('takes properties set before it was defined', async () => {
  const el: any = document.body.appendChild(document.createElement('qik-bar'))
  const navigate = vi.fn()
  el.navigate = navigate
  await import('../src/element')
  expect(bars[0]!.config.navigate).toBeTypeOf('function')
  bars[0]!.config.navigate('/x')
  expect(navigate).toHaveBeenCalledWith('/x')
})

it('reads attributes', () => {
  show('<qik-bar placeholder="Find" launcher="touch" store index="true" hotkey="false" use="weather, uuid" name="acme" class="x"></qik-bar>')
  expect(bars[0]!.config).toEqual({ id: 'acme', placeholder: 'Find', launcher: 'touch', store: true, index: true, hotkey: false, use: ['weather', 'uuid'], items: [] })
})

it('turns links and buttons into items and follows changes', async () => {
  const el = show(`<qik-bar>
    <a href="/billing" data-icon="card" data-section="Account" data-keywords="pay,invoice">Bill<b>ing</b></a>
    <button id="t">Toggle
      theme</button>
  </qik-bar>`)
  await tick()
  const [link, button] = bars[0]!.config.items
  expect(link).toMatchObject({ title: 'Billing', href: '/billing', icon: 'card', section: 'Account', keywords: ['pay', 'invoice'] })
  expect(button).toMatchObject({ id: 't', title: 'Toggle theme' })
  const click = vi.fn()
  document.getElementById('t')!.onclick = click
  button.run()
  expect(click).toHaveBeenCalledOnce()
  el.append(Object.assign(document.createElement('a'), { href: '/new', textContent: 'New' }))
  el.setAttribute('placeholder', 'Go')
  await tick()
  expect(bars[0]!.items().map(i => i.title)).toEqual(['Billing', 'Toggle theme', 'New'])
  expect(bars[0]!.config.placeholder).toBe('Go')
  const { log } = bars[0]!
  const { length } = log
  el.items = [{ title: 'First' }]
  expect(bars[0]!.items()[0]!.title).toBe('First')
  el.setAttribute('class', 'y')
  await tick()
  expect(log.length).toBe(length + 1)
})

it('hides its children, renders inline and fires events', () => {
  const el = show('<qik-bar inline><a href="/">Home</a></qik-bar>')
  expect(bars[0]!.config.inline).toBe(el.shadowRoot!.firstElementChild)
  expect(el.shadowRoot!.querySelector('slot')).toBeNull()
  const seen: string[] = []
  el.addEventListener('qik-open', e => seen.push((e as CustomEvent).detail.type))
  el.open()
  expect(seen).toEqual(['open'])
  document.body.append(el)
  expect(bars.length).toBe(1)
})
