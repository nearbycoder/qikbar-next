/** Ask for a file. It stays on this device. */
const choose = (accept) =>
  new Promise((done) => {
    const input = Object.assign(document.createElement('input'), { type: 'file', accept, onchange: () => done(input.files[0]), oncancel: () => done() })
    input.click()
  })

const size = (bytes) => (bytes < 1e6 ? `${Math.ceil(bytes / 1000)} KB` : `${(bytes / 1e6).toFixed(1)} MB`)

export default {
  id: 'image-resize',
  title: 'Image Resizer',
  about: 'Resize or convert a picture on your device. Nothing is uploaded.',
  icon: 'image',
  tags: ['Design'],
  items: [
    {
      title: 'Resize Image',
      keywords: ['scale', 'shrink', 'compress', 'convert', 'webp', 'jpeg', 'png', 'photo', 'picture', 'smaller'],
      async run() {
        const file = await choose('image/*')
        if (!file) return false
        const image = await createImageBitmap(file).catch(() => {})
        if (!image) throw new Error('The browser can’t read this file. Choose a PNG, JPEG, WebP, GIF or AVIF picture.')
        const { width, height } = image
        return {
          title: file.name,
          button: 'Download Image',
          form: [
            { name: 'width', label: 'Width in px', type: 'number', value: width, help: `Now ${width} × ${height} px, ${size(file.size)}. The height follows.`, check: (v) => (v >= 1 && v <= 16000 ? '' : 'Enter a width from 1 to 16000') },
            { name: 'type', label: 'Format', type: 'select', value: 'image/webp', options: [{ title: 'WebP, small', value: 'image/webp' }, { title: 'JPEG, works everywhere', value: 'image/jpeg' }, { title: 'PNG, exact', value: 'image/png' }] },
            { name: 'quality', label: 'Quality of WebP and JPEG', type: 'number', value: 85, check: (v) => (v >= 1 && v <= 100 ? '' : 'Enter a quality from 1 to 100') },
          ],
          async submit(values) {
            const canvas = document.createElement('canvas')
            canvas.width = Math.round(values.width)
            canvas.height = Math.max(1, Math.round((height * values.width) / width))
            const draw = canvas.getContext('2d')
            draw.imageSmoothingQuality = 'high'
            if (values.type === 'image/jpeg') {
              // JPEG has no transparency; without this it turns black.
              draw.fillStyle = '#fff'
              draw.fillRect(0, 0, canvas.width, canvas.height)
            }
            draw.drawImage(image, 0, 0, canvas.width, canvas.height)
            const blob = await new Promise((done) => canvas.toBlob(done, values.type, values.quality / 100))
            if (!blob) throw new Error('This size is too large for the browser. Enter a smaller width.')
            // Browsers that can't write WebP make a PNG.
            const name = `${file.name.replace(/\.\w+$/, '')}-${canvas.width}x${canvas.height}.${blob.type.slice(6).replace('jpeg', 'jpg')}`
            const href = URL.createObjectURL(blob)
            Object.assign(document.createElement('a'), { href, download: name }).click()
            setTimeout(() => URL.revokeObjectURL(href), 60000)
            return { toast: `${canvas.width} × ${canvas.height} px, ${size(blob.size)} instead of ${size(file.size)}` }
          },
        }
      },
    },
  ],
}

export const demo = 'resize image'

/** The person picks this file, or cancels. */
const picks = (file) => ({ window }) => {
  window.HTMLInputElement.prototype.click = function () {
    Object.defineProperty(this, 'files', { value: [file] })
    file ? this.onchange() : this.oncancel()
  }
}
const photo = /* @__PURE__ */ new File([/* @__PURE__ */ 'x'.repeat(250000)], 'beach.day.png', { type: 'image/png' })
const calls = []
const before = (page) => {
  picks(photo)(page)
  calls.length = 0
  Object.assign(page.window, { createImageBitmap: async () => ({ width: 1600, height: 900 }) })
  Object.assign(page.window.HTMLCanvasElement.prototype, {
    getContext: () => ({ fillRect: (...a) => calls.push(['fill', ...a]), drawImage: (_, ...a) => calls.push(['draw', ...a]) }),
    toBlob: (done, type, quality) => (calls.push([type, quality]), done(new Blob(['y'.repeat(40000)], { type }))),
  })
}
const did = (want) => () => JSON.stringify(calls) === JSON.stringify(want) || JSON.stringify(calls)
export const tests = [
  { before, item: 0, shows: ['beach.day.png', 'Now 1600 × 900 px, 250 KB'], then: { submit: { width: 800 }, downloads: 'beach.day-800x450.webp', preview: true, shows: '800 × 450 px, 40 KB instead of 250 KB', check: /* @__PURE__ */ did([['draw', 0, 0, 800, 450], ['image/webp', 0.85]]) } },
  { before, item: 0, submit: { width: 100, type: 'image/jpeg', quality: 50 }, downloads: 'beach.day-100x56.jpg', check: /* @__PURE__ */ did([['fill', 0, 0, 100, 56], ['draw', 0, 0, 100, 56], ['image/jpeg', 0.5]]) },
  { before, item: 0, submit: { width: 0 }, shows: 'from 1 to 16000' },
  { before: /* @__PURE__ */ picks(), item: 0, returns: false },
  { before: (page) => (picks(photo)(page), void Object.assign(page.window, { createImageBitmap: async () => { throw new Error('decode') } })), item: 0, fails: 'can’t read this file' },
]
