/** Hides everything around the text, and writes out where links go. */
const CSS = `@media print{nav,header:not(article header),footer:not(article footer),aside,form,iframe,video,audio,dialog,button,[role=navigation],[role=banner],[role=complementary],[role=contentinfo]{display:none!important}
*{background:none!important;color:#000!important;box-shadow:none!important;position:static!important}
body,main,article{width:auto!important;max-width:none!important;margin:0!important;padding:0!important}
main a[href^=http]::after{content:" (" attr(href) ")";font-size:.8em;word-break:break-all}
img,pre,table,blockquote{break-inside:avoid;max-width:100%!important}h1,h2,h3{break-after:avoid}pre{white-space:pre-wrap!important}}`

/** The bar must be gone first, because printing stops everything else on the page. */
const print = (ctx) => {
  ctx.close()
  setTimeout(() => window.print(), 100)
}

export default {
  id: 'page-print',
  title: 'Print Page',
  about: 'Print the page or save it as a PDF, as it is or with only the text.',
  icon: 'printer',
  tags: ['Page'],
  items: [
    { title: 'Print Page', keywords: ['pdf', 'paper'], run: print },
    {
      title: 'Print Text Only',
      keywords: ['pdf', 'clean', 'paper', 'without menus', 'save ink', 'article'],
      run(ctx) {
        // Pages with a strict policy block <style> elements, but not this.
        const sheet = new CSSStyleSheet()
        sheet.replaceSync(CSS)
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
        addEventListener('afterprint', () => (document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== sheet)), { once: true })
        print(ctx)
      },
    },
  ],
}

export const demo = 'print'

const before = ({ window }) => {
  const print = () => {
    window.document.title = window.document.adoptedStyleSheets[0]?.cssRules[0].cssText ?? 'as it is'
    window.dispatchEvent(new window.Event('afterprint'))
  }
  Object.assign(window, { print })
}
export const tests = [
  { before, item: 'Print Page', closed: true, wait: 100, check: ({ document }) => document.title === 'as it is' },
  { before, item: 'Print Text Only', wait: 100, check: ({ document }) => /^@media print/.test(document.title) && !document.adoptedStyleSheets.length },
]
