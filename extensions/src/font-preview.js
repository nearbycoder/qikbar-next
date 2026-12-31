const COMMON =
  'Arial,Arial Black,Avenir Next,Baskerville,Bookman Old Style,Calibri,Cambria,Candara,Cantarell,Century Gothic,Charter,Comic Sans MS,Consolas,Constantia,Corbel,Courier New,DejaVu Sans,Didot,Droid Sans,Fira Code,Fira Sans,Franklin Gothic Medium,Futura,Garamond,Geneva,Georgia,Gill Sans,Helvetica,Helvetica Neue,Hoefler Text,Impact,Inter,JetBrains Mono,Lato,Liberation Sans,Lucida Console,Lucida Grande,Menlo,Monaco,Montserrat,Noto Sans,Noto Serif,Open Sans,Optima,Palatino,Papyrus,Roboto,Rockwell,Segoe UI,SF Mono,Source Code Pro,Tahoma,Times New Roman,Trebuchet MS,Ubuntu,Verdana'.split(',')

/** A font is here if it changes the width of text that would otherwise use a generic font. */
function has(font, draw) {
  const width = (family) => ((draw.font = `72px ${family}`), draw.measureText('mmMWli10@&').width)
  return ['monospace', 'serif', 'sans-serif'].some((base) => width(`${JSON.stringify(font)}, ${base}`) !== width(base))
}

function picture(font) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  el.setAttribute('viewBox', '0 0 300 110')
  el.setAttribute('width', 300)
  for (const [y, size, text] of [[50, 44, 'Ag Qk 123'], [90, 19, 'Five boxing wizards jump']]) {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'text')
    for (const [k, v] of Object.entries({ x: 150, y, 'font-size': size, 'font-family': JSON.stringify(font), 'text-anchor': 'middle', fill: '#111' })) line.setAttribute(k, v)
    line.textContent = text
    el.append(line)
  }
  el.style.background = '#fff'
  return 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(el))
}

export default {
  id: 'font-preview',
  title: 'Installed Fonts',
  about: 'See which fonts this computer has, and what each of them looks like.',
  icon: 'text',
  tags: ['Design'],
  items: [
    {
      title: 'Preview Installed Fonts',
      keywords: ['typeface', 'font family', 'system fonts', 'check font', 'specimen', 'typography'],
      run() {
        const draw = document.createElement('canvas').getContext('2d')
        return {
          title: 'Installed Fonts',
          placeholder: 'Any font name',
          empty: 'This computer has no font by that name. Type the full name.',
          columns: 3,
          wait: 50,
          grid(query) {
            const q = query.trim()
            const names = COMMON.filter((name) => name.toLowerCase().includes(q.toLowerCase()))
            // Any other font can be checked by its full name.
            if (q && !names.some((name) => name.toLowerCase() === q.toLowerCase())) names.unshift(q)
            return names.filter((name) => has(name, draw)).map((title) => ({ title, image: picture(title), copy: `font-family: ${JSON.stringify(title)};` }))
          },
        }
      },
    },
  ],
}

export const demo = 'preview installed fonts'

/** A computer with nine fonts, one of them not in the list. */
const before = ({ window }) => {
  window.HTMLCanvasElement.prototype.getContext = () => ({
    font: '',
    measureText() {
      const first = this.font.match(/^72px (?:"(.*)", )?(.*)$/)
      return { width: { arial: 401, georgia: 402, 'times new roman': 500, 'zapf chancery': 404, 'courier new': 405, impact: 406, 'trebuchet ms': 407, verdana: 408, 'comic sans ms': 409 }[first[1]?.toLowerCase()] ?? { monospace: 600, serif: 500, 'sans-serif': 450 }[first[2]] }
    },
  })
}
export const tests = [
  { before, item: 0, rows: 8, shows: ['Arial', 'Georgia', 'Times New Roman'], preview: true, then: { pick: 'Georgia', copies: 'font-family: "Georgia";' } },
  { before, item: 0, type: 'Zapf Chancery', rows: 1, check: ({ rows }) => decodeURIComponent(rows[0].image).includes('font-family="&quot;Zapf Chancery&quot;"') },
  { before, item: 0, type: 'arial', rows: 1 },
  { before, item: 0, type: 'Papyrus', rows: 0, shows: 'no font by that name' },
]
