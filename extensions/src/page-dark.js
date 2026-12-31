// Pictures are inverted twice, so they look as before. Turning hues back would be nicer to links, but would spoil bright
// colors in pictures. Dialogs lie above the page and are not inverted with it, nor is what fills the screen.
const CSS = `html,:is(:modal,:popover-open),img,video,canvas,iframe,embed,object,[style*="background-image"]{filter:invert(1)!important}
[style*="background-image"] :is(img,video,canvas,iframe),:fullscreen,:fullscreen *{filter:none!important}`

let sheet

export default {
  id: 'page-dark',
  title: 'Invert Page Colors',
  about: 'Give a page without a dark mode dark colors. Images and videos keep theirs.',
  icon: 'moon',
  tags: ['Page'],
  items: [
    {
      title: 'Invert Page Colors',
      keywords: ['dark', 'night', 'black', 'eyes', 'contrast'],
      run() {
        if (sheet) {
          document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== sheet)
          sheet = undefined
          return { toast: 'Colors are back to normal' }
        }
        // Without a background of its own, the page would stay white around its content.
        const back = [document.documentElement, document.body].map((el) => getComputedStyle(el).backgroundColor).find((c) => c && !/^transparent$|, 0\)$/.test(c))
        // Pages with a strict policy block <style> elements, but not this.
        sheet = new CSSStyleSheet()
        sheet.replaceSync(`${CSS}html{background-color:${back ?? '#fff'}}`)
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
        return { toast: 'Colors inverted. Run it again to go back.' }
      },
    },
  ],
}

export const demo = 'invert page colors'
export const tests = [
  {
    item: 0,
    shows: 'Colors inverted',
    check: ({ document }) => /invert[^]*html ?\{ ?background-color: ?#fff/.test([...document.adoptedStyleSheets[0].cssRules].map((r) => r.cssText).join('')),
    then: { item: 0, shows: 'back to normal', check: ({ document }) => !document.adoptedStyleSheets.length },
  },
]
