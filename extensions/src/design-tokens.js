/** Every custom property that a readable style sheet declares, with its value on the page. */
function tokens() {
  const found = new Map()
  const read = (sheet) => {
    // The browser hides the rules of style sheets from other sites.
    try {
      return [...sheet.cssRules].map((r) => (r.styleSheet ? read(r.styleSheet) : r.cssText)).join('\n')
    } catch {
      return ''
    }
  }
  for (const sheet of [...document.styleSheets, ...document.adoptedStyleSheets]) {
    const css = read(sheet)
    for (const [, name, value] of css.matchAll(/(?<![\w(-])(--[^\s:;{}(),]+)\s*:([^;}]*)/g)) if (!found.has(name)) found.set(name, value.trim())
  }
  const root = getComputedStyle(document.documentElement)
  return [...found].map(([name, declared]) => [name, root.getPropertyValue(name).trim() || declared]).sort((a, b) => a[0].localeCompare(b[0], 'en', { numeric: true }))
}

const swatch = (color) => (!/["<&]/.test(color) && CSS.supports('color', color) ? `<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="${color}" stroke="#8888"/></svg>` : 'code')

export default {
  id: 'design-tokens',
  title: 'Page CSS Variables',
  about: 'Search the CSS variables of this page with their values.',
  icon: 'braces',
  tags: ['Page'],
  items: [
    {
      title: 'CSS Variables on This Page',
      keywords: ['design tokens', 'custom properties', 'theme', 'colors', 'spacing', 'var'],
      run() {
        const all = tokens()
        return {
          title: 'CSS Variables',
          placeholder: 'Name or value',
          empty: 'No CSS variable found. Style sheets from other sites can’t be read.',
          list: all.map(([title, value]) => ({
            title,
            subtitle: value.slice(0, 200),
            icon: swatch(value),
            copy: `var(${title})`,
            actions: [{ title: 'Copy Value', icon: 'copy', run: () => ({ copy: value }) }],
          })),
          actions: [{ title: 'Copy All', icon: 'code', run: () => ({ copy: `:root {\n${all.map((t) => `  ${t.join(': ')};\n`).join('')}}` }) }],
        }
      },
    },
  ],
}

export const demo = 'css variables on this page'

const html = `<html><head><style>
  :root { --brand: #f43f5e; --gap-10: 40px; --gap-2: 8px }
  @media (min-width: 1px) { .btn--primary:hover { --tone: rgb(1 2 3); color: var(--brand, red) } }
</style></head><body></body></html>`
const before = ({ window }) => void Object.defineProperty(window, 'CSS', { value: { supports: (_, v) => /^(#|rgb)/.test(v) } })
export const tests = [
  { html, before, item: 0, rows: 4, first: '--brand', shows: ['#f43f5e', '--gap-2\n8px\n--gap-10\n40px', '--tone\nrgb(1 2 3)'], then: { pick: '--gap-2', copies: 'var(--gap-2)' } },
  { html, before, item: 0, type: 'brand', rows: 1, action: 'Copy Value', copies: '#f43f5e' },
  { html, before, item: 0, action: 'Copy All', copies: /^:root \{\n  --brand: #f43f5e;\n(.+\n){3}\}$/ },
  { item: 0, rows: 0, shows: 'No CSS variable found' },
  {
    html: '<style>:root { --color-accent: #f97316; --color-primary: #6366f1; --color-surface: #f8fafc; --color-text: #0f172a; --font-body: Inter, sans-serif; --radius-card: 12px; --space-4: 16px }</style>',
    before, item: 0, preview: true, rows: 7, first: '--color-accent', shows: ['#6366f1', '--radius-card\n12px'],
  },
]
