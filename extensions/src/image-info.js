/** Ask for a file. It stays on this device. */
const choose = (accept) =>
  new Promise((done) => {
    const input = Object.assign(document.createElement('input'), { type: 'file', accept, onchange: () => done(input.files[0]), oncancel: () => done() })
    input.click()
  })

/** Camera, time and place from EXIF data, which JPEG, PNG, WebP and AVIF files mark in similar ways. */
function exif(buffer) {
  const v = new DataView(buffer)
  const file = new TextDecoder('latin1').decode(buffer)
  // The same data can also be written as text, which is called XMP.
  const place = file.includes('GPSLatitude') ? 'Yes, in the XMP data' : 'None found'
  const mark = /(?:Exif\0\0|eXIf|EXIF[^]{4})(?=II\*\0|MM\0\*)/.exec(file)
  if (!mark) return { 'Location in the file': place }
  const start = mark.index + mark[0].length
  const little = v.getUint16(start) === 0x4949
  const u16 = (p) => v.getUint16(p, little)
  const u32 = (p) => v.getUint32(p, little)
  /** The place of each value in a directory, by tag. */
  const read = (offset) => {
    const tags = {}
    for (let i = 0, p = start + offset + 2; i < u16(start + offset); i++, p += 12) {
      const long = u32(p + 4) * [1, 1, 2, 4, 8][u16(p + 2) - 1] > 4
      tags[u16(p)] = long ? start + u32(p + 8) : p + 8
    }
    return tags
  }
  const text = (p) => {
    let out = ''
    for (let c; p && (c = v.getUint8(p++)); ) out += String.fromCharCode(c)
    return out.trim()
  }
  const degrees = (p, ref) => ([0, 8, 16].reduce((sum, o, i) => sum + u32(p + o) / (u32(p + o + 4) || 1) / 60 ** i, 0) * (/[SW]/.test(text(ref)) ? -1 : 1)).toFixed(5)
  const main = read(u32(start + 4))
  const photo = main[0x8769] ? read(u32(main[0x8769])) : {}
  const gps = main[0x8825] ? read(u32(main[0x8825])) : {}
  const [maker, model] = [text(main[0x10f]), text(main[0x110])]
  return {
    // Some models start with the maker: “Canon”, “Canon EOS 40D”.
    Camera: model.startsWith(maker) ? model : `${maker} ${model}`.trim(),
    Taken: text(photo[0x9003]).replace(/^(\d+):(\d+):/, '$1-$2-'),
    'Location in the file': gps[2] && gps[4] ? `${degrees(gps[2], gps[1])}, ${degrees(gps[4], gps[3])}` : place,
  }
}

const divisor = (a, b) => (b ? divisor(b, a % b) : a)

export default {
  id: 'image-info',
  title: 'Image Info',
  about: 'See size, format, camera and hidden location of a picture. Nothing is uploaded.',
  icon: 'info',
  tags: ['Design'],
  items: [
    {
      title: 'Inspect Image File',
      keywords: ['exif', 'metadata', 'dimensions', 'photo', 'picture', 'gps', 'location', 'camera', 'megapixels', 'resolution'],
      async run() {
        const file = await choose('image/*')
        if (!file) return false
        const image = await createImageBitmap(file).catch(() => {})
        if (!image) throw new Error('The browser can’t read this file. Choose a PNG, JPEG, WebP, GIF or AVIF picture.')
        const { width: w, height: h } = image
        const d = divisor(w, h)
        const all = {
          Dimensions: `${w} × ${h} px`,
          'Aspect ratio': w / d < 100 ? `${w / d}:${h / d}` : (w / h).toFixed(3) + ':1',
          Pixels: `${((w * h) / 1e6).toFixed(2)} megapixels`,
          Format: file.type.slice(6).toUpperCase(),
          'File size': file.size < 1e6 ? `${(file.size / 1000).toFixed(1)} KB` : `${(file.size / 1e6).toFixed(1)} MB`,
          Changed: new Date(file.lastModified).toLocaleString(),
        }
        // Broken EXIF data must not hide the rest.
        try {
          Object.assign(all, exif(await file.arrayBuffer()))
        } catch {
          all['Location in the file'] = 'Can’t be read'
        }
        return { title: file.name, empty: 'No such detail', list: Object.entries(all).filter(([, v]) => v).map(([hint, title]) => ({ id: hint, title, hint, keywords: [hint], copy: title })) }
      },
    },
  ],
}

export const demo = 'inspect image file'

/** The person picks this file, or cancels. */
const picks = (file) => ({ window }) => {
  window.HTMLInputElement.prototype.click = function () {
    Object.defineProperty(this, 'files', { value: [file] })
    file ? this.onchange() : this.oncancel()
  }
}
const bitmap = (width, height) => ({ window }) => void Object.assign(window, { createImageBitmap: async () => ({ width, height }) })
const both = (...all) => (page) => all.forEach((f) => f(page))
/** A JPEG header with a comment first, then big-endian EXIF: Make, Model, date, and 48°51'29.6"N 2°17'40.2"W. */
function jpeg() {
  const v = new DataView(new ArrayBuffer(400))
  const text = (p, s) => [...s].forEach((c, i) => v.setUint8(p + i, c.charCodeAt()))
  const tag = (p, id, type, count, value) => (v.setUint16(p, id), v.setUint16(p + 2, type), v.setUint32(p + 4, count), typeof value === 'string' ? text(p + 8, value) : v.setUint32(p + 8, value))
  v.setUint16(0, 0xffd8)
  v.setUint16(2, 0xfffe)
  v.setUint16(4, 6)
  v.setUint16(10, 0xffe1)
  v.setUint16(12, 380)
  text(14, 'Exif')
  const t = 20
  text(t, 'MM')
  v.setUint16(t + 2, 42)
  v.setUint32(t + 4, 8)
  v.setUint16(t + 8, 4)
  tag(t + 10, 0x10f, 2, 4, 'Abc')
  tag(t + 22, 0x110, 2, 9, 200)
  tag(t + 34, 0x8769, 4, 1, 80)
  tag(t + 46, 0x8825, 4, 1, 110)
  text(t + 200, 'Camera 7')
  v.setUint16(t + 80, 1)
  tag(t + 82, 0x9003, 2, 20, 220)
  text(t + 220, '2025:06:01 09:30:00')
  v.setUint16(t + 110, 4)
  tag(t + 112, 1, 2, 2, 'N')
  tag(t + 124, 2, 5, 3, 250)
  tag(t + 136, 3, 2, 2, 'W')
  tag(t + 148, 4, 5, 3, 280)
  ;[48, 1, 51, 1, 296, 10].forEach((n, i) => v.setUint32(t + 250 + i * 4, n))
  ;[2, 1, 17, 1, 402, 10].forEach((n, i) => v.setUint32(t + 280 + i * 4, n))
  return v.buffer
}
export const tests = [
  {
    before: /* @__PURE__ */ both(/* @__PURE__ */ picks(/* @__PURE__ */ new File([/* @__PURE__ */ 'x'.repeat(259200)], 'wide.png', { type: 'image/png', lastModified: /* @__PURE__ */ Date.UTC(2025, 0, 2, 3, 4) })), /* @__PURE__ */ bitmap(1920, 1080)),
    item: 0,
    rows: 7,
    shows: ['wide.png', '1920 × 1080 px', '16:9', '2.07 megapixels', 'PNG', '259.2 KB', '1/2/2025, 3:04:00 AM', 'None found'],
    then: { pick: 'px', copies: '1920 × 1080 px' },
  },
  { before: /* @__PURE__ */ both(/* @__PURE__ */ picks(/* @__PURE__ */ new File([/* @__PURE__ */ jpeg()], 'a.jpg', { type: 'image/jpeg' })), /* @__PURE__ */ bitmap(1001, 700)), item: 0, shows: ['1.430:1', 'Abc Camera 7', '2025-06-01 09:30:00', '48.85822, -2.29450'] },
  { before: /* @__PURE__ */ both(/* @__PURE__ */ picks(/* @__PURE__ */ new File(['\xff\xd8 broken'], 'a.jpg', { type: 'image/jpeg' })), /* @__PURE__ */ bitmap(1000, 701)), item: 0, rows: 7, shows: ['1.427:1', 'None found'] },
  { before: /* @__PURE__ */ both(/* @__PURE__ */ picks(/* @__PURE__ */ new File([/* @__PURE__ */ new Uint8Array(/* @__PURE__ */ jpeg()).map((b, i) => (i > 219 && i < 226 ? 'Abc 40'.charCodeAt(i - 220) : b))], 'a.jpg', { type: 'image/jpeg' })), /* @__PURE__ */ bitmap(10, 10)), item: 0, shows: 'Abc 40', hides: 'Abc Abc' },
  // In a PNG the data follows a chunk called eXIf, without the word “Exif”.
  { before: /* @__PURE__ */ both(/* @__PURE__ */ picks(/* @__PURE__ */ new File(['PNG eXIf', /* @__PURE__ */ jpeg().slice(20)], 'a.png', { type: 'image/png' })), /* @__PURE__ */ bitmap(10, 10)), item: 0, shows: ['Abc Camera 7', '48.85822, -2.29450'] },
  { before: /* @__PURE__ */ both(/* @__PURE__ */ picks(/* @__PURE__ */ new File(['<x exif:GPSLatitude="1"/>'], 'a.jpg', { type: 'image/jpeg' })), /* @__PURE__ */ bitmap(10, 10)), item: 0, shows: 'Yes, in the XMP data' },
  { before: /* @__PURE__ */ both(/* @__PURE__ */ picks(/* @__PURE__ */ new File(['Exif\0\0II*\0\xff\xff\xff\xff'], 'a.jpg', { type: 'image/jpeg' })), /* @__PURE__ */ bitmap(10, 10)), item: 0, shows: 'Can’t be read' },
  { before: /* @__PURE__ */ picks(), item: 0, returns: false },
  { before: /* @__PURE__ */ both(/* @__PURE__ */ picks(/* @__PURE__ */ new File(['x'], 'a.txt')), ({ window }) => void Object.assign(window, { createImageBitmap: async () => { throw new Error('decode') } })), item: 0, fails: 'can’t read this file' },
  { before: /* @__PURE__ */ both(/* @__PURE__ */ picks(/* @__PURE__ */ new File([/* @__PURE__ */ jpeg(), /* @__PURE__ */ 'x'.repeat(386e3)], 'paris.jpg', { type: 'image/jpeg', lastModified: /* @__PURE__ */ Date.UTC(2025, 5, 1, 9, 30) })), /* @__PURE__ */ bitmap(1600, 1200)), item: 0, shows: ['paris.jpg', '4:3', '386.4 KB', '48.85822, -2.29450'], preview: true },
]
