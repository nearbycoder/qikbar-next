import { h } from './dom.js'
import type { Mount } from './internal.js'
import { form as words } from './labels/en/form.js'
import type { Field, FormView, Result } from './types.js'

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement

/** What was typed, so that leaving a form and coming back loses nothing. */
const drafts = new WeakMap<FormView, Record<string, any>>()

const css = /* css */ `.form{width:100%;overflow:auto;padding:16px;display:grid;gap:1em;align-content:start;
>div{display:grid;gap:.35em;justify-items:start}
>.check{grid-template-columns:auto 1fr;align-items:center;small{grid-column:2}}
label{font-weight:600}small{color:var(--m);font-weight:400}
.bad{padding:.1em .5em;background:var(--a);color:var(--o);&:empty{display:none}}
input,select,textarea{width:100%;padding:.5em .65em;background:var(--b);border:var(--g);border-radius:var(--c)}
textarea{min-height:6em;resize:vertical}
[type=checkbox]{width:1.1em;height:1.1em;accent-color:var(--a)}
[aria-invalid=true]{border-color:var(--f)}
:focus-visible{border-color:var(--f);box-shadow:0 0 0 2px var(--a)}
button{justify-self:start;font-weight:600;padding:8px 14px;border-radius:var(--c);background:var(--a);&,&:hover{color:var(--o)}&:focus-visible{outline:2px solid var(--f);outline-offset:2px}}
&[aria-busy]{cursor:progress;button{opacity:.6}}}`

function control(f: Field, id: string, value: any): Control {
  const props = {
    id,
    name: f.name,
    placeholder: f.placeholder,
    required: !f.optional && f.type !== 'checkbox',
    'aria-describedby': `${id}h ${id}e`,
  }
  if (f.type === 'checkbox') return h('input', { ...props, type: 'checkbox', checked: !!value })
  let el: Control
  if (f.type === 'select') {
    el = h('select', props,
      (f.optional || value == null) && h('option', { value: '' }, f.placeholder ?? ''),
      ...(f.options ?? []).map((o) => typeof o === 'string' ? h('option', null, o) : h('option', { value: o.value }, o.title)))
  } else if (f.type === 'textarea') el = h('textarea', props)
  else el = h('input', { ...props, type: f.type ?? 'text', step: f.type === 'number' && 'any', autocomplete: f.type === 'password' && 'off' })
  el.value = value ?? ''
  return el
}

export const mount: Mount<FormView> = (host, view, frame, ui) => {
  ui.style('form', css)
  ui.words(words)
  const draft = drafts.get(view)
  let busy = false
  let gone = false

  const fields = view.form.map((f, i) => {
    const id = `f${i}`
    return { f, id, el: control(f, id, draft ? draft[f.name] : f.value), error: h('div', { class: 'bad', id: id + 'e' }) }
  })
  const failed = h('div', { class: 'bad', role: 'alert' })
  const title = view.button ?? ui.t('submit')

  const read = () => Object.fromEntries(fields.map(({ f, el }) => [f.name,
    f.type === 'checkbox' ? (el as HTMLInputElement).checked
      : f.type === 'number' ? (el.value ? Number(el.value) : undefined)
        : el.value]))

  const mark = ({ el, error }: typeof fields[number], message: string) => {
    error.textContent = message
    el.setAttribute('aria-invalid', String(!!message))
  }

  const send = async () => {
    if (busy) return
    const values = read()
    let first: Control | undefined
    failed.textContent = ''
    for (const field of fields) {
      const { el, f } = field
      const message = el.validity.valueMissing ? ui.t('required') : el.validationMessage || f.check?.(values[f.name], values) || ''
      mark(field, message)
      if (message && !first) {
        first = el
        el.focus()
        ui.announce(message)
      }
    }
    if (first) return
    busy = true
    form.setAttribute('aria-busy', 'true')
    try {
      const result: Result = await view.submit(values, frame.ctx)
      const { toast, copy } = Object(result)
      // Nothing left to come back to.
      if (result == null || toast || copy) drafts.delete(view)
      if (!gone) await ui.settle(result, frame.ctx)
      else if (toast) ui.toast(toast)
    } catch (e) {
      failed.textContent = (e as Error)?.message || ui.t('failed')
    }
    busy = false
    form.removeAttribute('aria-busy')
  }

  const form = h('form', {
    class: 'form',
    novalidate: true,
    onsubmit(e: Event) {
      e.preventDefault()
      send()
    },
    oninput(e: Event) {
      drafts.set(view, read())
      const field = fields.find(({ el }) => el === e.target)
      if (field) mark(field, '')
    },
    // Keys that edit or submit belong to the form; Escape and shortcuts go on to the bar.
    onkeydown(e: KeyboardEvent) {
      const mod = e.metaKey || e.ctrlKey
      if (mod && e.key === 'Enter') {
        e.preventDefault()
        send()
      } else if (mod || e.key === 'Escape') return
      e.stopPropagation()
    },
  }, ...fields.map(({ f, id, el, error }) => {
    const check = f.type === 'checkbox'
    const label = h('label', { for: id }, f.label ?? f.name, !check && f.optional && h('small', null, ' ' + ui.t('optional')))
    return h('div', { class: check && 'check' },
      check && el, label, !check && el,
      f.help && h('small', { id: id + 'h' }, f.help), error)
  }), failed, h('button', null, title))
  host.append(form)

  return {
    actions: () => [{ title, shortcut: 'mod+enter', run: () => (send(), false) }],
    focus: () => (fields[0]?.el ?? form).focus(),
    destroy: () => void (gone = true),
  }
}
