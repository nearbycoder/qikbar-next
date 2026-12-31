let sheet

export default {
  id: 'outline-elements',
  title: 'Outline Elements',
  about: 'Draw a line around every element, with a color for each level of nesting.',
  icon: 'layers',
  tags: ['Page'],
  items: [
    {
      title: 'Toggle Element Outlines',
      keywords: ['debug', 'layout', 'boxes', 'borders', 'css', 'pesticide', 'inspect'],
      run() {
        if (sheet) {
          document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== sheet)
          sheet = undefined
          return { toast: 'Outlines off' }
        }
        sheet = new CSSStyleSheet()
        // An outline takes no space, so nothing moves. Deeper rules come later and win.
        const rules = Array.from({ length: 16 }, (_, i) => `body ${'* '.repeat(i + 1)}{outline:1px solid hsl(${(i * 137) % 360} 90% 50%)!important}`)
        sheet.replaceSync(rules.join(''))
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
        return { toast: 'Outlines on. Run it again to turn them off.' }
      },
    },
  ],
}

export const demo = 'toggle element outlines'
export const tests = [
  {
    item: 0,
    shows: 'Outlines on',
    check({ document }) {
      const rules = [...document.adoptedStyleSheets[0].cssRules].map((r) => r.cssText)
      return rules.length === 16 && /^body \* \{.*hsl\(0 90% 50%\)/.test(rules[0]) && /^body \* \* \* \{/.test(rules[2])
    },
    then: { item: 0, shows: 'Outlines off', check: ({ document }) => document.adoptedStyleSheets.length === 0 },
  },
]
