/** Ask for a file. It stays on this device. */
const choose = (accept) =>
  new Promise((done) => {
    const input = Object.assign(document.createElement('input'), { type: 'file', accept, onchange: () => done(input.files[0]), oncancel: () => done() })
    input.click()
  })

const hex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')

/** The main colors: similar pixels are counted together, then close colors are merged. */
function main(pixels) {
  const groups = new Map()
  let total = 0
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue
    const rgb = [...pixels.slice(i, i + 3)]
    const key = rgb.map((v) => v >> 4).join()
    const g = groups.get(key) ?? { n: 0, sum: [0, 0, 0] }
    groups.set(key, g)
    g.n++
    total++
    rgb.forEach((v, k) => (g.sum[k] += v))
  }
  const found = []
  for (const g of [...groups.values()].sort((a, b) => b.n - a.n)) {
    const rgb = g.sum.map((v) => v / g.n)
    const near = found.find((f) => Math.hypot(...f.rgb.map((v, k) => v - rgb[k])) < 50)
    near ? (near.n += g.n) : found.push({ rgb, n: g.n })
  }
  return found.sort((a, b) => b.n - a.n).slice(0, 10).map(({ rgb, n }) => [hex(rgb), (100 * n) / total])
}

export default {
  id: 'image-colors',
  title: 'Image Colors',
  about: 'Get the main colors of a picture as hex codes. Nothing is uploaded.',
  icon: 'palette',
  tags: ['Design'],
  items: [
    {
      title: 'Get Colors from Image',
      keywords: ['palette', 'dominant', 'extract', 'photo', 'picture', 'colour', 'hex', 'swatches'],
      async run() {
        const file = await choose('image/*')
        if (!file) return false
        const image = await createImageBitmap(file).catch(() => {})
        if (!image) throw new Error('The browser can’t read this file. Choose a PNG, JPEG, WebP, GIF or AVIF picture.')
        const canvas = document.createElement('canvas')
        const scale = Math.min(1, 150 / Math.max(image.width, image.height))
        const w = (canvas.width = Math.ceil(image.width * scale))
        const h = (canvas.height = Math.ceil(image.height * scale))
        const draw = canvas.getContext('2d')
        draw.drawImage(image, 0, 0, w, h)
        const colors = main(draw.getImageData(0, 0, w, h).data)
        const actions = [{ title: 'Copy All Colors', icon: 'palette', run: () => ({ copy: colors.map(([c]) => c).join(' ') }) }]
        return {
          title: file.name,
          empty: 'This picture is fully transparent',
          list: colors.map(([title, share]) => ({ title, hint: share < 1 ? 'under 1%' : Math.round(share) + '%', icon: `<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="${title}" stroke="#8888"/></svg>`, copy: title, actions })),
        }
      },
    },
  ],
}

export const demo = 'get colors from image'

/** The person picks this file, or cancels. */
const picks = (file) => ({ window }) => {
  window.HTMLInputElement.prototype.click = function () {
    Object.defineProperty(this, 'files', { value: [file] })
    file ? this.onchange() : this.oncancel()
  }
}
/** A picture of 1000 × 500, whose small copy has these pixels: [count, r, g, b, alpha]. */
const shows = (...runs) => (page) => {
  picks(new File(['x'], 'cat.jpg'))(page)
  Object.assign(page.window, { createImageBitmap: async () => ({ width: 1000, height: 500 }) })
  page.window.HTMLCanvasElement.prototype.getContext = () => ({ drawImage() {}, getImageData: (x, y, w, h) => (w === 150 && h === 75 ? { data: new Uint8ClampedArray(runs.flatMap(([n, ...p]) => Array(n).fill(p).flat())) } : null) })
}
export const tests = [
  { before: (page) => (shows([42, 58, 134, 168, 255], [27, 233, 196, 142, 255], [16, 244, 241, 222, 255], [9, 38, 70, 83, 255], [6, 224, 122, 95, 255])(page), picks(new File(['x'], 'beach.jpg'))(page)), item: 0, preview: true, rows: 5, first: '#3a86a8', shows: ['beach.jpg', '42%', '#e9c48e'] },
  // The two reds are close, so they count as one, with the color of the more frequent.
  { before: /* @__PURE__ */ shows([30, 200, 0, 0, 255], [50, 0, 0, 255, 255], [25, 210, 10, 10, 255], [1, 0, 255, 0, 255], [94, 9, 9, 9, 0]), item: 0, rows: 3, shows: ['cat.jpg', '#c80000', '52%', '#0000ff', '47%', '#00ff00', 'under 1%'], then: { pick: 0, copies: '#c80000' } },
  { before: /* @__PURE__ */ shows([2, 0, 0, 0, 255], [1, 255, 255, 255, 255]), item: 0, action: 'All Colors', copies: '#000000 #ffffff' },
  { before: /* @__PURE__ */ shows([5, 1, 2, 3, 0]), item: 0, rows: 0, shows: 'fully transparent' },
  { before: /* @__PURE__ */ picks(), item: 0, returns: false },
  { before: (page) => (picks(new File(['x'], 'a.txt'))(page), void Object.assign(page.window, { createImageBitmap: async () => { throw new Error('decode') } })), item: 0, fails: 'can’t read this file' },
]
