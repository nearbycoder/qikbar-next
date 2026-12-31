// Versions 1 to 20 with error correction level M: up to 666 bytes. For each version, in base 36,
// the error correction bytes of one block, and the number of blocks.
const ECC = 'agqiogimmqummoossqqq'
const BLOCKS = '11122444555899aabdeg'

/** A QR code as rows of true (dark) and false. */
function encode(text) {
  const bytes = [...new TextEncoder().encode(text)]
  let v = 0
  let ecc, blocks, room, header
  do {
    if (++v > 20) throw new Error('This address is too long for a QR code. The limit is 666 characters.')
    const n = Math.floor(v / 7) + 2
    const modules = (16 * v + 128) * v + 64 - (v > 1 ? (25 * n - 10) * n - 55 : 0) - (v > 6 ? 36 : 0)
    ecc = parseInt(ECC[v - 1], 36)
    blocks = parseInt(BLOCKS[v - 1], 36)
    room = (modules >> 3) - ecc * blocks
    header = v > 9 ? 4 : 2
  } while (bytes.length + header / 2 + 1 > room)

  // Mode 4 is bytes. Then come the length, the text, an end mark and filler.
  const hex = (n, size) => n.toString(16).padStart(size, '0')
  const data = ('4' + hex(bytes.length, header) + bytes.map((b) => hex(b, 2)).join('') + '0').padEnd(room * 2, 'ec11').match(/../g).map((b) => parseInt(b, 16))

  // Reed–Solomon error correction, with multiplication through logarithms.
  const exp = []
  const log = []
  for (let i = 0, x = 1; i < 255; i++, x = x > 127 ? (x * 2) ^ 285 : x * 2) log[(exp[i] = x)] = i
  const times = (a, b) => (a && b ? exp[(log[a] + log[b]) % 255] : 0)
  let poly = [1]
  for (let i = 0; i < ecc; i++) poly = [...poly, 0].map((c, k) => c ^ times(poly[k - 1] ?? 0, exp[i]))
  const parts = Array.from({ length: blocks }, (_, i) => {
    const short = Math.floor(room / blocks)
    return data.splice(0, short + (i >= blocks - (room % blocks)))
  })
  const checks = parts.map((part) => {
    const rest = Array(ecc).fill(0)
    for (const b of part) {
      const f = b ^ rest.shift()
      rest.push(0)
      for (let k = 0; k < ecc; k++) rest[k] ^= times(poly[k + 1], f)
    }
    return rest
  })
  const mix = (all) => all.at(-1).flatMap((_, i) => all.flatMap((part) => part[i] ?? []))
  const bits = [...mix(parts), ...mix(checks)].map((b) => b.toString(2).padStart(8, '0')).join('')

  const size = 17 + 4 * v
  const grid = Array.from({ length: size }, () => Array(size))
  const set = (x, y, dark) => grid[y] && x >= 0 && x < size && (grid[y][x] ??= !!dark)
  /** Squares inside each other. `light` lists the light ones, from the middle. */
  const target = (x, y, r, light) => {
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) set(x + i, y + j, !light.includes(Math.max(Math.abs(i), Math.abs(j))))
  }
  for (const [x, y] of [[3, 3], [size - 4, 3], [3, size - 4]]) target(x, y, 4, [2, 4])
  if (v > 1) {
    const n = Math.floor(v / 7) + 1
    const step = Math.ceil((v * 4 + 4) / (n * 2)) * 2
    const at = [6, ...Array.from({ length: n }, (_, i) => size - 7 - i * step)]
    for (const x of at) for (const y of at) if (grid[y][x] === undefined) target(x, y, 2, [1])
  }
  for (let i = 8; i < size - 8; i++) set(i, 6, i % 2 < 1), set(6, i, i % 2 < 1)
  // Level M with mask 0. Every reader knows all masks, so there is no search for the prettiest.
  for (let i = 0; i < 15; i++) {
    const dark = (0x5412 >> i) & 1
    set(8, i < 6 ? i : i < 8 ? i + 1 : size - 15 + i, dark)
    set(i < 8 ? size - 1 - i : i < 9 ? 7 : 14 - i, 8, dark)
  }
  set(8, size - 8, 1)
  if (v > 6) {
    let rest = v
    for (let i = 0; i < 12; i++) rest = (rest << 1) ^ ((rest >> 11) * 0x1f25)
    for (let i = 0; i < 18; i++) {
      const dark = (((v << 12) | rest) >> i) & 1
      const [a, b] = [size - 11 + (i % 3), Math.floor(i / 3)]
      set(a, b, dark), set(b, a, dark)
    }
  }
  // The data goes up and down in columns of two, from the right.
  let i = 0
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right = 5
    for (let k = 0; k < size; k++)
      for (const x of [right, right - 1]) {
        const y = (right + 1) & 2 ? k : size - 1 - k
        if (grid[y][x] === undefined) grid[y][x] = (bits[i++] === '1') !== ((x + y) % 2 === 0)
      }
  }
  return grid
}

/** The side of the picture, and the dark squares as a path. */
function draw(text) {
  const grid = encode(text)
  return [grid.length + 8, grid.map((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : '')).join('')).join('')]
}

function svg(text) {
  const [side, path] = draw(text)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 ${side} ${side}" shape-rendering="crispEdges"><path fill="#fff" d="M-4-4h${side}v${side}h-${side}z"/><path d="${path}"/></svg>`
}

export default {
  id: 'page-qr',
  title: 'Page QR Code',
  about: 'Show a QR code to open this page on a phone. It is made in your browser.',
  icon: 'qr',
  tags: ['Page'],
  items: [
    {
      title: 'Page QR Code',
      keywords: ['phone', 'scan', 'mobile', 'share', 'link'],
      run(ctx) {
        const [side, path] = draw(location.href)
        const [code, dark] = ['svg', 'path'].map((tag) => document.createElementNS('http://www.w3.org/2000/svg', tag))
        code.setAttribute('viewBox', `-4 -4 ${side} ${side}`)
        code.setAttribute('shape-rendering', 'crispEdges')
        code.style.cssText = 'display:block;width:min(80vw,70vh)'
        dark.setAttribute('d', path)
        // Pages may set a color for all their icons.
        dark.style.fill = '#000'
        code.append(dark)
        const dialog = document.createElement('dialog')
        dialog.style.cssText = 'margin:auto;padding:12px;border:0;border-radius:12px;background:#fff;cursor:pointer;filter:none!important'
        dialog.ariaLabel = 'QR code of this page'
        dialog.append(code)
        dialog.onclick = dialog.onclose = () => dialog.remove()
        document.body.append(dialog)
        ctx.close()
        dialog.showModal()
      },
    },
    { title: 'Copy Page QR Code as SVG', keywords: ['image', 'download', 'link'], quiet: true, run: () => ({ copy: svg(location.href), toast: 'SVG copied' }) },
  ],
}

export const demo = 'page qr code'
export const tests = [
  {
    item: 0,
    preview: true,
    closed: true,
    check({ document }) {
      const dialog = document.querySelector('dialog')
      const ok = dialog.querySelector('svg').getAttribute('viewBox') === '-4 -4 33 33'
      dialog.click()
      return ok && !document.querySelector('dialog')
    },
  },
  { item: 1, copies: /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="-4 -4 33 33"/, shows: 'SVG copied' },
]
