const EMOJI = /\p{RGI_Emoji}/v
const make = (text) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text x="50" y=".9em" text-anchor="middle" font-size="88">${text}</text></svg>`
const url = (text) => 'data:image/svg+xml,' + make(text).replace(/[<>"#%]/g, encodeURIComponent)

/** Swap the icon of this tab. Returns what puts the old ones back. */
function wear(href) {
  const old = [...document.querySelectorAll('link[rel~=icon]')]
  const link = Object.assign(document.createElement('link'), { rel: 'icon', href })
  for (const el of old) el.remove()
  document.head.append(link)
  return () => {
    link.remove()
    document.head.append(...old)
  }
}

export default {
  id: 'favicon-from-emoji',
  title: 'Emoji Favicon',
  about: 'Turn an emoji into a favicon, as one line of HTML or an SVG file.',
  icon: 'smile',
  tags: ['Design'],
  items: [
    {
      title: 'Create Emoji Favicon',
      keywords: ['icon', 'tab', 'svg', 'link', 'site', 'logo'],
      run: () => ({
        title: 'Emoji Favicon',
        placeholder: 'One emoji',
        empty: 'Type or paste one emoji, such as 🚀',
        wait: 0,
        list(query) {
          const emoji = query.match(EMOJI)?.[0]
          if (!emoji) return []
          return [
            { title: 'Copy HTML Tag', subtitle: 'Goes into the head of the page', icon: emoji, copy: `<link rel="icon" href="${url(emoji)}">` },
            {
              title: 'Download SVG File',
              icon: 'download',
              run: () => void Object.assign(document.createElement('a'), { href: 'data:image/svg+xml,' + encodeURIComponent(make(emoji)), download: 'favicon.svg' }).click(),
            },
            {
              title: 'Try It on This Tab',
              icon: 'eye',
              run(ctx) {
                ctx.toast({ title: 'Look at the tab', undo: wear(url(emoji)) })
                ctx.close()
              },
            },
          ]
        },
      }),
    },
  ],
}

export const demo = 'emoji favicon'

const html = '<html><head><link rel="shortcut icon" href="/old.ico"></head><body></body></html>'
const icons = (document) => [...document.querySelectorAll('link')].map((l) => l.getAttribute('href').slice(0, 10)).join()
export const tests = [
  { item: 0, rows: 0, shows: 'Type or paste one emoji' },
  {
    item: 0,
    type: '🚀',
    rows: 3,
    then: { pick: 0, copies: '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22%3E%3Ctext x=%2250%22 y=%22.9em%22 text-anchor=%22middle%22 font-size=%2288%22%3E🚀%3C/text%3E%3C/svg%3E">', preview: true },
  },
  { item: 0, type: 'see 👩‍💻 2', pick: 0, copies: /%3E👩‍💻%3C\/text/ },
  { item: 0, type: '🚀', pick: 1, downloads: 'favicon.svg' },
  { html, item: 0, type: '🚀', pick: 2, shows: 'Look at the tab', check: ({ document }) => icons(document) === 'data:image', then: { undo: true, check: ({ document }) => icons(document) === '/old.ico' } },
  { item: 0, type: 'rocket', rows: 0 },
]
