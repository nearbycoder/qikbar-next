/** Theme swatches, on the landing page and in the builder. */

import type { Bar, Theme } from '../../packages/qikbar/src/types'
import { $, all } from './dom'

type Knob = 'accent' | 'onAccent' | 'bg' | 'fg' | 'danger' | 'radius' | 'width' | 'font' | 'shader'
/** Where a swatch keeps each value. Colors that differ in the dark are a `light-dark()`. */
const VARS = { accent: '--a', onAccent: '--t', bg: '--p', fg: '--f', radius: '--r', font: '--n' } as const
/** A shader as a template string. */
const literal = (glsl: string) => '`\n' + glsl.replace(/[`\\$]/g, '\\$&') + '\n`'
/** Themes that are named after their shader. */
const SHADERS = ['blood', 'chrome', 'glass']
const COLORS = ['accent', 'bg', 'fg'] as const

const hex = (color: string) => '#' + color.match(/\d+/g)!.slice(0, 3).map((n) => (+n).toString(16).padStart(2, '0')).join('')
const quote = (text: string) => `'${text.replace(/['\\]/g, '\\$&')}'`
const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())

export function themes(bar: Bar) {
  const swatches = all<HTMLButtonElement>('[data-theme-name]')
  if (!swatches.length) return
  const form = $<HTMLFormElement>('#knobs')
  let swatch = swatches[0]!
  const changed = new Set<Knob>()
  const knob = (name: Knob) => (form!.elements.namedItem(name) as HTMLInputElement).value.trim()
  const editor = $<HTMLTextAreaElement>('#shader')
  let said = ''

  const apply = () => {
    const name = swatch.dataset.themeName!
    const mine: Partial<Record<Knob, string>> = {}
    for (const k of changed) if (knob(k)) mine[k] = knob(k)
    if (mine.shader == 'own') mine.shader = editor!.value.trim()
    const recolored = COLORS.some((k) => mine[k])
    if (!recolored && changed.has('shader') && !mine.shader && SHADERS.includes(name)) mine.shader = ''
    // The text goes with its background: one of them alone may be unreadable in the other appearance.
    if (mine.bg || mine.fg) mine.bg = knob('bg'), mine.fg = knob('fg')
    const base: typeof mine = {}
    // A theme's own colors have a light and a dark side, so new ones replace them all.
    if (name != 'crimson') {
      if (recolored) for (const k of COLORS) mine[k] = knob(k)
      for (const k in VARS) {
        const value = swatch.style.getPropertyValue(VARS[k as keyof typeof VARS])
        if (value && !(recolored && /accent|bg|fg/i.test(k))) base[k as Knob] = value
      }
      if (SHADERS.includes(name) && !changed.has('shader')) base.shader = name
    }
    const own = Object.keys(mine).length > 0
    bar.set({ theme: own ? { ...base, ...mine } : (name as Theme & string) })
    for (const b of swatches) b.ariaPressed = String(!own && b == swatch)
    if (!form) return
    // The bar reports a shader that doesn't work once.
    const shown = mine.shader ?? base.shader ?? ''
    if (shown != said) said = shown, $('#shader-says')!.textContent = ''

    const written = mine.shader && !SHADERS.includes(mine.shader)
    const spread = own && !recolored && name != 'crimson' ? name.replace(/-(.)/g, (_, c) => c.toUpperCase()) : ''
    const lines = Object.entries(spread ? mine : { ...base, ...mine }).map(([k, v]) => `    ${k}: ${k == 'shader' && written ? literal(v) : quote(v)},\n`).join('')
    $('#theme-code')!.textContent = own
      ? `${spread && `import { ${spread} } from '@qikbar/qikbar/themes'\n\n`}qikbar({\n  theme: {\n${spread && `    ...${spread},\n`}${lines}  },\n})`
      : `qikbar({ theme: '${name}' })`
    const { shader, ...values } = { ...base, ...mine }
    const rules = Object.entries(values).map(([k, v]) => `    --qik-${kebab(k)}: ${v};\n`).join('')
    const tag = (more = '') => `<script src="https://qikbar.com/q.js"${more} async></script>`
    $('#theme-tag')!.textContent = own
      ? [rules && `<style>\n  :root {\n${rules}  }\n</style>`, written ? `<script>\n  addEventListener('qikbar', (e) => e.detail.set({ theme: { shader: ${literal(shader!)} } }))\n</script>\n${tag()}` : tag(shader && ` data-shader="${shader}"`)].filter(Boolean).join('\n')
      : tag(name == 'crimson' ? '' : ` data-theme="${name}"`)
  }
  const fill = () => {
    if (!form) return
    changed.clear()
    for (const input of all<HTMLInputElement>('#knobs [type=text]')) input.value = ''
    const probe = document.createElement('i')
    swatch.append(probe)
    for (const k of [...COLORS, 'danger'] as const) {
      // No theme has a danger colour of its own.
      probe.style.color = k == 'danger' ? 'light-dark(#c02027,#ff8086)' : `var(${VARS[k]})`
      ;(form.elements.namedItem(k) as HTMLInputElement).value = hex(getComputedStyle(probe).color)
    }
    probe.remove()
    const { themeName = '' } = swatch.dataset
    ;(form.elements.namedItem('shader') as HTMLSelectElement).value = SHADERS.includes(themeName) ? themeName : ''
  }
  const pick = (to: HTMLButtonElement) => { swatch = to; fill(); apply() }

  for (const b of swatches) b.addEventListener('click', () => pick(b))
  form?.addEventListener('input', (e) => { changed.add((e.target as HTMLInputElement).name as Knob); apply() })
  form?.addEventListener('reset', (e) => { e.preventDefault(); pick(swatches[0]!) })
  let typing = 0
  editor?.addEventListener('input', () => {
    clearTimeout(typing)
    typing = window.setTimeout(() => {
      ;(form!.elements.namedItem('shader') as HTMLSelectElement).value = 'own'
      changed.add('shader')
      apply()
    }, 300)
  })
  bar.on((e) => { if (editor && e.type == 'error' && e.message.startsWith('Shader')) $('#shader-says')!.textContent = e.message })
  form?.addEventListener('submit', (e) => e.preventDefault())
  // `/themes?preset=nord`, which the site linked to before 1.0.
  const wanted = form && swatches.find((b) => b.dataset.themeName == new URLSearchParams(location.search).get('preset'))
  wanted ? pick(wanted) : fill()
}
