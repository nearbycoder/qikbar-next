const pick = () =>
  new Promise((done) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.onchange = () => done(input.files[0])
    input.oncancel = () => done()
    input.click()
  })

const read = (file) =>
  new Promise((done, fail) => {
    const reader = new FileReader()
    reader.onload = () => done(reader.result)
    reader.onerror = () => fail(new Error('This file can’t be read'))
    reader.readAsDataURL(file)
  })

const size = (n) => (n < 1024 ? `${n} B` : `${(n / 1024).toFixed(1)} KB`)

export default {
  id: 'base64-image',
  title: 'Image to Data URL',
  about: 'Turn a picture into Base64 for CSS, HTML or Markdown. It never leaves your device.',
  icon: 'image',
  tags: ['Data'],
  items: [
    {
      title: 'Convert Image to Data URL',
      keywords: ['base64', 'inline', 'embed', 'file', 'png', 'svg', 'uri'],
      async run() {
        const file = await pick()
        if (!file) return false
        if (!file.type.startsWith('image/')) throw new Error('Choose an image file')
        const url = await read(file)
        const rows = {
          'Data URL': url,
          'CSS background': `background-image: url("${url}");`,
          'HTML image': `<img src="${url}" alt="">`,
          Markdown: `![](${url})`,
          'Base64 only': url.split(',')[1],
        }
        return {
          title: `${file.name}: ${size(file.size)}, ${size(url.length)} as text`,
          list: Object.entries(rows).map(([title, copy]) => ({ title, subtitle: copy.slice(0, 40), icon: 'image', copy })),
        }
      },
    },
  ],
}

export const demo = 'image to data url'

const choose = (file) => ({ window }) => {
  window.HTMLInputElement.prototype.click = function () {
    Object.defineProperty(this, 'files', { value: [file] })
    this.dispatchEvent(new window.Event(file ? 'change' : 'cancel'))
  }
}
export const tests = [
  {
    before: (page) => choose(new page.window.File(['abc'], 'dot.png', { type: 'image/png' }))(page),
    item: 0,
    rows: 5,
    shows: ['dot.png: 3 B, 26 B as text', 'data:image/png;base64,YWJj'],
    then: { pick: 'CSS background', copies: 'background-image: url("data:image/png;base64,YWJj");' },
  },
  { before: (page) => choose(new page.window.File(['abc'], 'a.txt', { type: 'text/plain' }))(page), item: 0, fails: 'Choose an image file' },
  { before: choose(), item: 0, closed: false },
  {
    before: (page) => choose(new page.window.File(['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2l10 18H2z"/></svg>'], 'logo.svg', { type: 'image/svg+xml' }))(page),
    item: 0,
    preview: true,
    shows: ['logo.svg: 92 B', 'data:image/svg+xml;base64,PHN2Zy'],
  },
]
