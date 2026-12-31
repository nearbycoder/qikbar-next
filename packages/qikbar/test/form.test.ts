// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'
import { mount } from '../src/form'
import type { FormView } from '../src/types'
import { fakeUI, tick } from './fake-ui'

function open(view: FormView, fake = fakeUI()) {
  fake.host.replaceChildren()
  const handle = mount(fake.host, view, fake.frame, fake.ui)
  const field = (name: string) => fake.host.querySelector<HTMLInputElement>(`[name="${name}"]`)!
  const type = (name: string, value: string) => {
    field(name).value = value
    field(name).dispatchEvent(new Event('input', { bubbles: true }))
  }
  const press = (key: string, name: string, init = {}) => {
    const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
    field(name).dispatchEvent(e)
    return e
  }
  return { ...fake, handle, field, type, press }
}

describe('form', () => {
  it('ties labels, help and errors to inputs', () => {
    const { host, field } = open({ form: [{ name: 'email', type: 'email', label: 'Email <b>', help: 'Work address' }, { name: 'ok', type: 'checkbox', optional: true }], submit() {} })
    const label = host.querySelector('label')!
    expect(label.textContent).toBe('Email <b>')
    expect(label.getAttribute('for')).toBe(field('email').id)
    const [help, error] = field('email').getAttribute('aria-describedby')!.split(' ')
    expect(host.querySelector('#' + help)!.textContent).toBe('Work address')
    expect(host.querySelector('#' + error)!.textContent).toBe('')
  })

  it('returns typed values with defaults', async () => {
    const submit = vi.fn(() => ({ toast: 'Sent' }))
    const { handle, type, ctx, ui } = open({
      form: [
        { name: 'name' }, { name: 'n', type: 'number' }, { name: 'none', type: 'number', optional: true }, { name: 'yes', type: 'checkbox', value: true },
        { name: 'pick', type: 'select', options: ['a', { title: 'B', value: 'b' }], value: 'b' }, { name: 'note', type: 'textarea', value: 'hi\nyou' },
      ],
      submit,
    })
    type('name', 'Ada')
    type('n', '1.5')
    expect(handle.actions!()[0]!.run(ctx, { title: '' })).toBe(false)
    await tick()
    expect(submit).toHaveBeenCalledWith({ name: 'Ada', n: 1.5, none: undefined, yes: true, pick: 'b', note: 'hi\nyou' }, ctx)
    expect(ui.settle).toHaveBeenCalledWith({ toast: 'Sent' }, ctx)
  })

  it('stops at invalid fields, says why and focuses the first', async () => {
    const submit = vi.fn()
    const { host, ui, field, type, press } = open({
      form: [{ name: 'a', optional: true }, { name: 'b' }, { name: 'c', check: (v, all) => v === all.a ? undefined : 'Must match' }, { name: 'd', type: 'select', options: ['x'] }],
      submit,
    })
    type('c', 'zzz')
    press('Enter', 'b', { ctrlKey: true })
    await tick()
    expect(submit).not.toHaveBeenCalled()
    expect([...host.querySelectorAll('.bad')].map((e) => e.textContent)).toEqual(['', 'Required', 'Must match', 'Required', ''])
    expect(ui.root.activeElement).toBe(field('b'))
    expect(field('b').getAttribute('aria-invalid')).toBe('true')
    expect(ui.announce).toHaveBeenCalledWith('Required')
    type('b', 'x')
    expect(field('b').getAttribute('aria-invalid')).toBe('false')
  })

  it('keeps typing keys from the bar, but lets Escape and shortcuts through', () => {
    const { host, press } = open({ form: [{ name: 'a', type: 'textarea' }], submit() {} })
    const seen: string[] = []
    host.addEventListener('keydown', (e) => seen.push((e as KeyboardEvent).key))
    press('Enter', 'a')
    press('ArrowDown', 'a')
    press('Escape', 'a')
    press('k', 'a', { metaKey: true })
    expect(seen).toEqual(['Escape', 'k'])
  })

  it('is busy while submitting, once, and shows what went wrong', async () => {
    let fail!: (e: Error) => void
    const submit = vi.fn(() => new Promise<void>((_, no) => (fail = no)))
    const { host, press, type, field } = open({ form: [{ name: 'a' }], submit })
    type('a', 'x')
    press('Enter', 'a', { metaKey: true })
    press('Enter', 'a', { metaKey: true })
    expect(submit).toHaveBeenCalledTimes(1)
    expect(host.querySelector('form')!.getAttribute('aria-busy')).toBe('true')
    fail(new Error('Server is down'))
    await tick()
    expect(host.querySelector('form')!.hasAttribute('aria-busy')).toBe(false)
    expect(host.querySelector('[role=alert]')!.textContent).toBe('Server is down')
    expect(field('a').value).toBe('x')
  })

  it('keeps a draft until the form is done', async () => {
    const view: FormView = { form: [{ name: 'a', value: 'start' }], submit: () => {} }
    const one = open(view)
    one.type('a', 'draft')
    one.handle.destroy!()
    const two = open(view)
    expect(two.field('a').value).toBe('draft')
    two.press('Enter', 'a', { ctrlKey: true })
    await tick()
    expect(open(view).field('a').value).toBe('start')
  })

  it('does not move the bar when the user has left', async () => {
    const { handle, press, ui } = open({ form: [{ name: 'a', value: 1 }], submit: async () => { await tick(); return { toast: 'Saved' } } })
    press('Enter', 'a', { ctrlKey: true })
    handle.destroy!()
    await tick()
    await tick()
    expect(ui.settle).not.toHaveBeenCalled()
    expect(ui.toast).toHaveBeenCalledWith('Saved')
  })
})
