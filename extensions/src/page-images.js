/** The size of the file. With srcset, an img only tells the size it is meant to be shown at. */
const measure = (url, img) =>
  img && (!img.naturalWidth || !(img.srcset || img.closest('picture')))
    ? img
    : new Promise((done) => {
        const file = new Image()
        file.onload = () => done(file)
        file.onerror = () => done(img ?? file)
        file.src = url
        // A slow server must not keep the list waiting.
        setTimeout(file.onerror, 2000)
      })

async function images() {
  const all = new Map()
  for (const img of document.querySelectorAll('img')) {
    const url = img.currentSrc || img.src
    if (url && !all.has(url)) all.set(url, img)
  }
  for (const el of document.querySelectorAll('body, body *'))
    for (const [, url] of (getComputedStyle(el).backgroundImage || '').matchAll(/url\("(.+?)"\)/g)) if (!all.has(url)) all.set(url)
  return Promise.all([...all].map(async ([url, img]) => {
    const { naturalWidth, naturalHeight } = await measure(url, img)
    const alt = img?.alt
    const inline = !/^https?:/.test(url)
    const file = inline ? 'inline image' : url.split(/[?#]/)[0].split('/').pop() || url
    return {
      id: url,
      title: `${naturalWidth ? `${naturalWidth}×${naturalHeight}` : 'Not loaded'}  ${file.slice(0, 80)}`,
      keywords: [alt ?? 'background'],
      image: url,
      // A tab can't be opened with a data: or blob: address.
      [inline ? 'copy' : 'href']: url,
      actions: [
        { title: 'Download', icon: 'download', run: () => void Object.assign(document.createElement('a'), { href: url, target: '_blank', download: inline ? 'image' : file }).click() },
        { title: 'Copy Address', icon: 'copy', run: () => ({ copy: url }) },
        { title: 'Copy Alternative Text', icon: 'text', run: () => (alt ? { copy: alt } : { toast: 'This image has no alternative text' }) },
      ],
    }
  }))
}

export default {
  id: 'page-images',
  title: 'Page Images',
  about: 'See all images of this page with their real size, and open or download them.',
  icon: 'image',
  tags: ['Page'],
  items: [
    {
      title: 'Images on This Page',
      keywords: ['pictures', 'photos', 'download', 'save', 'extract', 'dimensions', 'gallery'],
      run: async () => ({ title: 'Page Images', placeholder: 'File name, size or description', empty: 'No image found', columns: 4, grid: await images() }),
    },
  ],
}

export const demo = 'images on this page'

const html = `<img src="/img/hero.jpg?w=1600" alt="A beach"><img src="/img/hero.jpg?w=1600"><img src="https://cdn.example/logo.svg"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="Dot"><img>`
const before = ({ document }) => void Object.defineProperties(document.querySelector('img'), { naturalWidth: { value: 1600 }, naturalHeight: { value: 900 } })
export const tests = [
  {
    html: '<img src="/beach.jpg"><img src="/harbor.jpg"><img src="/team.webp"><img src="/map.png"><img src="/logo.svg"><img src="/icon.png">',
    before({ document }) {
      const sizes = [[2400, 1600], [1600, 1067], [1280, 720], [1024, 768], [320, 80], [64, 64]]
      document.querySelectorAll('img').forEach((img, i) => Object.defineProperties(img, { naturalWidth: { value: sizes[i][0] }, naturalHeight: { value: sizes[i][1] } }))
    },
    item: 0,
    rows: 6,
    first: '2400×1600  beach.jpg',
    preview: true,
  },
  { html, before, item: 0, rows: 3, first: '1600×900  hero.jpg', shows: ['Not loaded  logo.svg', 'inline image'], then: { pick: 0, opens: 'https://site.example/img/hero.jpg?w=1600' } },
  { html, item: 0, type: 'beach', rows: 1, action: 'Download', downloads: 'hero.jpg' },
  { html, item: 0, select: 'logo', action: 'Copy Address', copies: 'https://cdn.example/logo.svg' },
  { html, item: 0, select: 'logo', action: 'Alternative', shows: 'has no alternative text' },
  { html, item: 0, select: 0, action: 'Alternative', copies: 'A beach' },
  { html, item: 0, pick: 'inline', copies: /^data:image\/gif/ },
  {
    // An image twice as sharp as it is shown, and a background.
    html: '<img src="/a.jpg" srcset="/a@2x.jpg 2x"><div style="background-image: url(&quot;https://cdn.example/b.png&quot;)"></div>',
    before({ window, document }) {
      Object.defineProperty(document.querySelector('img'), 'naturalWidth', { value: 400 })
      window.Image = class {
        naturalWidth = 800
        naturalHeight = 600
        set src(url) {
          queueMicrotask(this.onload)
        }
      }
    },
    item: 0,
    rows: 2,
    first: '800×600  a.jpg',
    shows: '800×600  b.png',
  },
  { item: 0, rows: 0, shows: 'No image found' },
]
