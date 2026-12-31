import { describe, expect, it } from 'vitest'
import * as all from '../src/themes'
import type { Theme } from '../src/types'
import { css } from '../src/styles'

/** The default colours from ARCHITECTURE.md, which a theme may leave alone. */
const base = {
  light: { accent: '#c8142f', onAccent: '#ffffff', bg: '#ffffff', fg: '#0f0d0d' },
  dark: { accent: '#ea2c45', onAccent: '#0a0a0a', bg: '#161413', fg: '#f2f2f2' },
}

/** How much of the text colour is in muted text: subtitles, hints, headings. */
const muted = +/--m:.*currentColor (\d+)%/.exec(css)![1]! / 100
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt((hex.length === 4 ? hex.replace(/\w/g, '$&$&') : hex).slice(i, i + 2), 16))
const mix = (fg: string, bg: string) => '#' + rgb(fg).map((c, i) => Math.round(c * muted + rgb(bg)[i]! * (1 - muted)).toString(16).padStart(2, '0')).join('')

function luminance(hex: string) {
  const [r, g, b] = rgb(hex).map((n) => {
    const c = n / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m) as [number, number]
  return (x + 0.05) / (y + 0.05)
}

// `auto` is whatever the page is; `test/browser` checks it.
describe.each(Object.entries(all.themes).filter(([name]) => name != 'auto'))('%s', (name, theme: Theme) => {
  it.each(['light', 'dark'] as const)('is readable in %s', (mode) => {
    const { light, dark, ...shared } = theme
    const t = { ...base[mode], ...shared, ...(mode === 'light' ? light : dark) }
    for (const key of ['accent', 'onAccent', 'bg', 'fg'] as const) expect(t[key]).toMatch(/^#([\da-f]{3}|[\da-f]{6})$/)
    expect(contrast(t.fg, t.bg), 'fg on bg').toBeGreaterThanOrEqual(4.5)
    expect(contrast(mix(t.fg, t.bg), t.bg), 'muted fg on bg').toBeGreaterThanOrEqual(4.5)
    expect(contrast(t.onAccent, t.accent), 'onAccent on accent').toBeGreaterThanOrEqual(4.5)
    // The selected row must stand out from the surface.
    expect(contrast(t.accent, t.bg), 'accent against bg').toBeGreaterThan(1.3)
  })

  it('has a named export', () => {
    expect((all as Record<string, unknown>)[name.replace(/-(\w)/g, (_, c) => c.toUpperCase())]).toBe(theme)
  })
})

it('measures contrast as WCAG does', () => {
  expect(contrast('#000', '#fff')).toBeCloseTo(21)
  expect(contrast('#777777', '#fff')).toBeCloseTo(4.48, 2)
})
