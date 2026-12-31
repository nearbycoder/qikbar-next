import type { Theme, ThemeName } from './types.js'

// Muted text is 72% of `fg`, so where a palette's own text colour is too faint for that, `fg` here is a stronger one.

/** Red ink on paper, or on black. This is the default look, so it changes nothing. */
export const crimson: Theme = {}

/** Highlighter yellow. */
export const marker: Theme = {
  accent: '#ffdf3d',
  onAccent: '#15171c',
  light: { bg: '#fff', fg: '#15171c' },
  dark: { bg: '#17191f', fg: '#eceef2' },
}

export const ink: Theme = {
  light: { accent: '#15171c', onAccent: '#fff' },
  dark: { accent: '#eceef2', onAccent: '#15171c' },
}

export const nord: Theme = {
  accent: '#88c0d0',
  onAccent: '#2e3440',
  light: { bg: '#eceff4', fg: '#2e3440' },
  dark: { bg: '#2e3440', fg: '#eceff4' },
}

export const dracula: Theme = {
  light: { accent: '#644ac9', onAccent: '#fffbeb', bg: '#fffbeb', fg: '#1f1f1f' },
  dark: { accent: '#bd93f9', onAccent: '#282a36', bg: '#282a36', fg: '#f8f8f2' },
}

export const catppuccin: Theme = {
  light: { accent: '#8839ef', onAccent: '#fff', bg: '#eff1f5', fg: '#36384d' },
  dark: { accent: '#cba6f7', onAccent: '#1e1e2e', bg: '#1e1e2e', fg: '#cdd6f4' },
}

export const tokyoNight: Theme = {
  light: { accent: '#7aa2f7', onAccent: '#1a1b26', bg: '#e1e2e7', fg: '#2b3048' },
  dark: { accent: '#7aa2f7', onAccent: '#1a1b26', bg: '#1a1b26', fg: '#c0caf5' },
}

export const rosePine: Theme = {
  light: { accent: '#286983', onAccent: '#faf4ed', bg: '#faf4ed', fg: '#3d3957' },
  dark: { accent: '#c4a7e7', onAccent: '#191724', bg: '#191724', fg: '#e0def4' },
}

export const gruvbox: Theme = {
  accent: '#fabd2f',
  onAccent: '#282828',
  light: { bg: '#fbf1c7', fg: '#3c3836' },
  dark: { bg: '#282828', fg: '#ebdbb2' },
}

export const solarized: Theme = {
  accent: '#2aa198',
  onAccent: '#002b36',
  light: { bg: '#fdf6e3', fg: '#073642' },
  dark: { bg: '#002b36', fg: '#b8c4c3' },
}

export const github: Theme = {
  light: { accent: '#0969da', onAccent: '#fff', bg: '#fff', fg: '#1f2328' },
  dark: { accent: '#4493f8', onAccent: '#0d1117', bg: '#0d1117', fg: '#f0f6fc' },
}

export const forest: Theme = {
  light: { accent: '#1f6b45', onAccent: '#fff', bg: '#f6f9f4', fg: '#17261d' },
  dark: { accent: '#7fce9b', onAccent: '#0e1a13', bg: '#121d16', fg: '#e2ece4' },
}

export const ocean: Theme = {
  light: { accent: '#0b6e8f', onAccent: '#fff', bg: '#f3f9fb', fg: '#0d2530' },
  dark: { accent: '#5cc8e8', onAccent: '#071a22', bg: '#0b1f29', fg: '#dcecf2' },
}

export const ember: Theme = {
  light: { accent: '#ff7a45', onAccent: '#2a0f05', bg: '#fff9f6', fg: '#2b1710' },
  dark: { accent: '#ff7a45', onAccent: '#2a0f05', bg: '#1f1411', fg: '#f6e6df' },
}

export const paper: Theme = {
  font: 'ui-serif,Georgia,serif',
  radius: '3px',
  light: { accent: '#a63a1b', onAccent: '#fff', bg: '#fbfaf5', fg: '#1d1b18' },
  dark: { accent: '#e8a386', onAccent: '#1d1b18', bg: '#1d1b18', fg: '#ece7db' },
}

// ─── With a shader ──────────────────────────────────────────────────────────

/** It drips. */
export const blood: Theme = {
  shader: 'blood',
  light: { accent: '#b00a20', onAccent: '#fff', bg: '#fff', fg: '#1a0507' },
  dark: { accent: '#b00a20', onAccent: '#fff', bg: '#0f0708', fg: '#f6e9ea' },
}

/** Liquid metal. */
export const chrome: Theme = {
  shader: 'chrome',
  radius: '12px',
  accent: '#c2c9d4',
  onAccent: '#0b0c0f',
  light: { bg: '#eceef2', fg: '#101216' },
  dark: { bg: '#17191d', fg: '#f0f2f6' },
}

/** The page shows through. */
export const glass: Theme = {
  shader: 'glass',
  radius: '18px',
  light: { accent: '#0a5fd6', onAccent: '#fff', bg: '#fff', fg: '#0c1016' },
  dark: { accent: '#8ec5ff', onAccent: '#06121f', bg: '#14181f', fg: '#f3f6fa' },
}

// ─── The page's own look ────────────────────────────────────────────────────

/** Names that design systems give their main colour. shadcn/ui before 2025 keeps only the numbers of an `hsl()`. */
const BRAND = ['--color-primary', '--primary', '--color-brand', '--brand', '--brand-color', '--primary-color', '--color-accent', '--accent-color', '--bs-primary', '--md-sys-color-primary']
const look = (el: Element) => getComputedStyle(el)
const token = (name: string) => look(document.documentElement).getPropertyValue(name).trim()
/** What the page sets as `--qik-…` stays as it is. */
const free = (name: string) => !token('--qik-' + name)
const isColor = (text: string) => !!text && CSS.supports('color', text)
const solid = (color: string) => !/^(rgba|transparent)|\/|^$/.test(color)
const numbers = (color: string) => (color.match(/-?[\d.]+/g) || []).map(Number)
/** Not grey. Other notations than these are rare, and chosen for their colour. */
const vivid = (color: string) => {
  const [a = 0, b = 0, c = 0] = numbers(color)
  return color.startsWith('rgb') ? Math.max(a, b, c) - Math.min(a, b, c) > 40 : color.startsWith('oklch') ? b > 0.04 : !/^(ok)?lab/.test(color) || Math.hypot(b, c) > (color[0] == 'o' ? 0.04 : 12)
}
const dark = (color: string) => {
  const [a = 0, b = 0, c = 0] = numbers(color)
  return color.startsWith('rgb') ? a * 0.3 + b * 0.59 + c * 0.11 < 128 : /^ok/.test(color) ? a < 0.5 : a < 50
}

const start = () => document.querySelector('main') || document.body
/** The first background behind the content that isn't see-through. */
const ground = () => {
  for (let el: Element | null = start(); el; el = el.parentElement) if (solid(look(el).backgroundColor)) return look(el).backgroundColor
}
/** The page's own buttons, those in the content first. */
const buttons = () => [...document.querySelectorAll('main button,main [class*=btn],main [class*=button]'), ...document.querySelectorAll('button,[type=submit],[class*=btn],[class*=button]')]
  .slice(0, 60).filter((el) => solid(look(el).backgroundColor))
const brand = () => {
  for (const name of BRAND) {
    const value = token(name)
    const color = isColor(value) ? value : `hsl(${value})`
    if (value && isColor(color)) return color
  }
  const fills = buttons().map((el) => look(el).backgroundColor)
  const links = [...document.querySelectorAll('main a[href],a[href]')].slice(0, 60).map((el) => look(el).color)
  // Blue and purple links are the browser's, not a choice.
  return fills.find(vivid) || links.find((color) => vivid(color) && !/^rgb\((0, 0, 238|85, 26, 139)\)$/.test(color)) || (ground() && look(start()).color)
}

/** Read from the page each time the bar opens and when the page turns dark or light, so it follows a redesign too. */
export const auto = {
  get accent() { return free('accent') ? brand() : undefined },
  get bg() { return free('bg') ? ground() : undefined },
  // Without a background of its own the page is white, or dark by the browser's choice, and so is the bar.
  get fg() { return free('fg') && ground() ? look(start()).color : undefined },
  get font() { return free('font') ? look(start()).fontFamily : undefined },
  get radius() {
    if (!free('radius')) return
    const [corner = '3px'] = [token('--radius'), ...buttons().slice(0, 1).map((el) => look(el).borderTopLeftRadius)].filter((r) => /^[\d.]+(px|rem|em)$/.test(r))
    // Pills are fine for a button, not for a bar.
    return `min(${corner}, 16px)`
  },
  /** A page can be dark without saying so. */
  get mode() {
    const color = ground()
    return color && (dark(color) ? 'dark' : 'light')
  },
} as Theme

export const themes: Record<ThemeName, Theme> = {
  auto, crimson, marker, ink, nord, dracula, catppuccin, 'tokyo-night': tokyoNight, 'rose-pine': rosePine, gruvbox,
  solarized, github, forest, ocean, ember, paper, blood, chrome, glass,
}
