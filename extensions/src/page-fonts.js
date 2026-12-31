/** The fonts of all visible text, with how many letters each sets. */
function count() {
  const fonts = new Map()
  let total = 0
  for (const el of document.body.querySelectorAll('*')) {
    const letters = [...el.childNodes].reduce((sum, n) => sum + (n.nodeType === 3 ? n.data.trim().length : 0), 0)
    if (!letters || /^(script|style|noscript|template)$/.test(el.localName) || el.checkVisibility?.() === false) continue
    const { fontFamily, fontSize, fontWeight } = getComputedStyle(el)
    const font = fonts.get(fontFamily) ?? { letters: 0, sizes: new Set(), weights: new Set() }
    fonts.set(fontFamily, font)
    font.letters += letters
    total += letters
    font.sizes.add(Math.round(parseFloat(fontSize) * 10) / 10)
    font.weights.add(fontWeight)
  }
  const list = (set) => [...set].sort((a, b) => a - b).join(', ')
  return [...fonts]
    .sort((a, b) => b[1].letters - a[1].letters)
    .map(([stack, f]) => ({
      id: stack,
      title: stack.split(',')[0].replace(/["']/g, ''),
      hint: `${Math.round((100 * f.letters) / total)}%`,
      keywords: [stack],
      detail: `**Font stack**\n\n\`font-family: ${stack};\`\n\n**Sizes:** ${list(f.sizes)} px\n\n**Weights:** ${list(f.weights)}\n\nThe browser uses the first font of the stack that is loaded or installed.`,
      copy: `font-family: ${stack};`,
    }))
}

export default {
  id: 'page-fonts',
  title: 'Page Fonts',
  about: 'List the fonts, sizes and weights this page uses, most used first.',
  icon: 'text',
  tags: ['Page'],
  items: [
    {
      title: 'Fonts on This Page',
      keywords: ['typeface', 'font family', 'which font', 'whatfont', 'typography', 'size', 'weight'],
      run: () => ({ title: 'Page Fonts', empty: 'This page has no text in that font', split: true, list: count() }),
    },
  ],
}

export const demo = 'fonts on this page'

const html = `<h1 style="font-family: Inter, sans-serif; font-size: 32px; font-weight: 700">Title</h1>
  <p style="font-family: Inter, sans-serif; font-size: 16px; font-weight: 400">Fifteen letters</p><script>var ignored = 1</script>
  <code style="font-family: Menlo, monospace; font-size: 13.333px; font-weight: 400">12345</code>`
export const tests = [
  {
    html,
    item: 0,
    rows: 2,
    first: 'Inter',
    shows: ['80%', 'Menlo\n20%', '**Sizes:** 16, 32 px', '**Weights:** 400, 700'],
    then: [{ select: 'Menlo', shows: '**Sizes:** 13.3 px' }, { pick: 0, copies: 'font-family: Inter, sans-serif;' }],
  },
  { html, item: 0, type: 'mono', rows: 1, first: 'Menlo' },
  { html: '<p> </p>', item: 0, rows: 0, shows: 'no text' },
]
