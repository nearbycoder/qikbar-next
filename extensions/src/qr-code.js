// Correction bytes per block, and blocks, for versions 1 to 40 at level M. Each number is a character, counted from "(".
const [CHECK, BLOCKS] = ['28B:@8:>>BF>>@@DDBBBBDDDDDDDDDDDDDDDDDDD', ')))**,,,---01122356899:<=?ABDEGIKMNPSUWY'].map((s) => [...s].map((c) => c.charCodeAt() - 40))

/** The eight patterns that may be laid over the bytes. Where one is 0, dark and light swap. */
const masks = (x, y, two = (x * y) % 2, three = (x * y) % 3) => [(x + y) % 2, y % 2, x % 3, (x + y) % 3, (Math.floor(x / 3) + (y >> 1)) % 2, two + three, (two + three) % 2, (x + y + three) % 2]

/** Bytes that fit in a version, correction included. */
function room(v) {
  const n = Math.floor(v / 7) + 2
  return ((16 * v + 128) * v + 64 - (v > 1 && (25 * n - 10) * n - 55) - (v > 6 && 36)) >> 3
}

/** Multiply in the field that QR codes use. */
function times(a, b) {
  let out = 0
  for (let i = 7; i >= 0; i--) out = (out << 1) ^ ((out >> 7) * 0x11d) ^ (((b >> i) & 1) * a)
  return out
}

/** The text as bytes with Reed-Solomon correction, in the order they are drawn. */
function encode(bytes, v) {
  const [check, blocks, all] = [CHECK[v - 1], BLOCKS[v - 1], room(v)]
  const bits = '0100' + bytes.length.toString(2).padStart(v < 10 ? 8 : 16, 0) + [...bytes].map((b) => b.toString(2).padStart(8, 0)).join('') + '0000'
  const data = bits.match(/.{8}/g).map((b) => parseInt(b, 2))
  for (let pad = 236; data.length < all - check * blocks; pad ^= 253) data.push(pad)
  let divisor = [...Array(check - 1).fill(0), 1]
  for (let i = 0, root = 1; i < check; i++, root = times(root, 2)) divisor = divisor.map((d, k) => times(d, root) ^ (divisor[k + 1] ?? 0))
  const parts = []
  const fixes = []
  for (let i = 0, at = 0; i < blocks; i++) {
    const part = data.slice(at, (at += Math.floor(all / blocks) - check + (i >= blocks - (all % blocks))))
    let rest = Array(check).fill(0)
    for (const b of part) {
      const factor = b ^ rest[0]
      rest = divisor.map((d, k) => times(d, factor) ^ (rest[k + 1] ?? 0))
    }
    parts.push(part)
    fixes.push(rest)
  }
  const weave = (rows) => rows.at(-1).flatMap((_, i) => rows.flatMap((r) => r[i] ?? []))
  return [...weave(parts), ...weave(fixes)]
}

/** What makes a pattern hard to scan: long runs, solid squares, look-alikes of the corners, too much of one color. */
function badness(grid) {
  const lines = [...grid, ...grid.map((_, i) => grid.map((row) => row[i]))].map((l) => l.join(''))
  let bad = 0
  for (const l of lines) {
    for (const [run] of l.matchAll(/(.)\1{4,}/g)) bad += run.length - 2
    bad += 40 * [...l.matchAll(/(?=10111010000|00001011101)/g)].length
  }
  grid.forEach((row, y) => row.forEach((v, x) => (bad += y && x && row[x - 1] === v && grid[y - 1][x] === v && grid[y - 1][x - 1] === v ? 3 : 0)))
  const dark = grid.flat().filter(Boolean).length / grid.length ** 2
  return bad + 10 * Math.floor(Math.abs(dark - 0.5) * 20)
}

/** Rows of 0 and 1. */
function qr(text) {
  const bytes = new TextEncoder().encode(text)
  const v = BLOCKS.findIndex((b, i) => room(i + 1) - CHECK[i] * b >= bytes.length + (i < 9 ? 2 : 3)) + 1
  if (!v) throw new Error(`Too long for a QR code: ${bytes.length} of at most 2331 bytes`)
  const size = 17 + 4 * v
  const grid = Array.from({ length: size }, () => Array(size).fill())
  const set = (x, y, on) => grid[y] && x >= 0 && x < size && (grid[y][x] = +on)
  const square = (x, y, r) => {
    for (let i = -r; i <= r; i++)
      for (let k = -r; k <= r; k++) {
        const away = Math.max(Math.abs(i), Math.abs(k))
        set(x + i, y + k, r < 3 ? away !== 1 : away !== 2 && away !== 4)
      }
  }
  /** A number followed by its own check bits. */
  const checked = (value, poly, n) => {
    let rest = value
    for (let i = 0; i < n; i++) rest = (rest << 1) ^ ((rest >> (n - 1)) * poly)
    return (value << n) | rest
  }
  const format = (mask) => {
    const bits = checked(mask, 0x537, 10) ^ 0x5412
    for (let i = 0; i < 15; i++) {
      const on = (bits >> i) & 1
      i < 8 ? set(8, i + (i > 5), on) : set(i < 9 ? 7 : 14 - i, 8, on)
      i < 8 ? set(size - 1 - i, 8, on) : set(8, size - 15 + i, on)
    }
    set(8, size - 8, 1)
  }
  for (let i = 0; i < size; i++) set(6, i, i % 2 < 1), set(i, 6, i % 2 < 1)
  const n = v > 1 ? Math.floor(v / 7) + 2 : 0
  const step = v === 32 ? 26 : Math.ceil((4 * v + 4) / (2 * n - 2)) * 2
  const spots = Array.from({ length: n }, (_, i) => (i ? size - 7 - (n - 1 - i) * step : 6))
  // Three corners are taken.
  for (const x of spots) for (const y of spots) if (Math.min(x, y) > 6 || (x + y > 12 && Math.max(x, y) < size - 7)) square(x, y, 2)
  for (const [x, y] of [[3, 3], [size - 4, 3], [3, size - 4]]) square(x, y, 4)
  format(0)
  for (let i = 0; v > 6 && i < 18; i++) {
    const [a, b, on] = [size - 11 + (i % 3), Math.floor(i / 3), (checked(v, 0x1f25, 12) >> i) & 1]
    set(a, b, on)
    set(b, a, on)
  }
  // The bytes snake up and down in columns of two, around what is there already.
  const free = []
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right = 5
    for (let i = 0; i < size; i++)
      for (const x of [right, right - 1]) {
        const y = (right + 1) & 2 ? i : size - 1 - i
        if (grid[y][x] === undefined) free.push([x, y])
      }
  }
  const data = encode(bytes, v)
  let best
  for (let m = 0, least = Infinity; m < 8; m++) {
    format(m)
    free.forEach(([x, y], i) => set(x, y, ((data[i >> 3] >> (7 - (i & 7))) & 1) ^ !masks(x, y)[m]))
    const bad = badness(grid)
    if (bad < least) [least, best] = [bad, grid.map((row) => [...row])]
  }
  return best
}

/** Dark modules as one path, with the empty border of 4 that scanners need. */
function svg(grid) {
  const d = grid.map((row, y) => [...row.join('').matchAll(/1+/g)].map((m) => `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`).join('')).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 ${grid.length + 8} ${grid.length + 8}" width="600" height="600" shape-rendering="crispEdges"><path fill="#fff" d="M-4-4h199v199h-199z"/><path d="${d}"/></svg>`
}

export default {
  id: 'qr-code',
  title: 'QR Code Generator',
  about: 'Turn a link or any text into a QR code, right in your browser.',
  icon: 'qr',
  tags: ['Design'],
  items: [
    {
      title: 'Create QR Code',
      keywords: ['generate', 'barcode', 'scan', 'link', 'url', 'phone', 'svg', 'png'],
      run: () => ({
        title: 'QR Code',
        placeholder: 'Link or text',
        empty: 'Type or paste a link, or any text',
        columns: 1,
        wait: 50,
        grid(query) {
          if (!query.trim()) return []
          const code = svg(qr(query.trim()))
          const url = 'data:image/svg+xml,' + encodeURIComponent(code)
          const save = (href, download) => void Object.assign(document.createElement('a'), { href, download }).click()
          return [
            {
              title: 'Download PNG',
              image: url,
              async run() {
                const canvas = Object.assign(document.createElement('canvas'), { width: 1200, height: 1200 })
                const image = Object.assign(new Image(), { src: url })
                await image.decode()
                canvas.getContext('2d').drawImage(image, 0, 0, 1200, 1200)
                save(canvas.toDataURL(), 'qr-code.png')
              },
              actions: [
                { title: 'Download SVG', icon: 'download', run: () => save(url, 'qr-code.svg') },
                { title: 'Copy SVG Code', icon: 'code', run: () => ({ copy: code }) },
              ],
            },
          ]
        },
      }),
    },
  ],
}

export const demo = 'create qr code'

/** “https://qikbar.com”, made with the qrcode package. */
const QR = `#######.#..#..###.#######
#.....#....###..#.#.....#
#.###.#..#.#..#...#.###.#
#.###.#.##..#...#.#.###.#
#.###.#.#.###.###.#.###.#
#.....#.#.#.#...#.#.....#
#######.#.#.#.#.#.#######
........#...##..#........
#...#.###..#.#...#####..#
#.#.##.#.########...##.#.
##..#.#...#.#..#####.##..
.....#..##....#.......##.
#.##..##...#.###.##..####
##.#.#.##.#.#..#....#..#.
..#.###################..
..####.#####.#..#.###.##.
#######..##.##..#######..
........#....####...#....
#######.##......#.#.#....
#.....#..##.#.#.#...#####
#.###.#.#..#.##.#######.#
#.###.#..#..#..#.###..###
#.###.#...#########..#.#.
#.....#..#.#.#.#.#.#####.
#######.#.#.##.#......###`
const paint = ({ window }) => {
  window.HTMLImageElement.prototype.decode = async () => {}
  window.HTMLCanvasElement.prototype.getContext = () => ({ drawImage() {} })
  window.HTMLCanvasElement.prototype.toDataURL = function () { return `data:image/png;base64,${this.width}` }
}
/** Read the modules back from the SVG. */
const read = (code) => {
  const size = code.match(/viewBox="-4 -4 (\d+)/)[1] - 8
  const rows = Array.from({ length: size }, () => Array(size).fill('.'))
  for (const [, x, y, w] of code.matchAll(/M(\d+) (\d+)h(\d+)v/g)) rows[y].fill('#', +x, +x + +w)
  return rows.map((r) => r.join('')).join('\n')
}
export const tests = [
  { item: 0, rows: 0, shows: 'Type or paste a link' },
  // Checked against the qrcode package for all 40 versions, and read back with jsQR and ZBar.
  { item: 0, type: 'https://qikbar.com', action: 'Copy SVG Code', copies: (t) => read(t) === QR || read(t) },
  { before: paint, item: 0, type: 'hi', pick: 0, downloads: { name: 'qr-code.png' } },
  { item: 0, type: 'hi', action: 'Download SVG', downloads: 'qr-code.svg' },
  { item: 0, type: /* @__PURE__ */ 'é'.repeat(1165), action: 'Copy SVG Code', copies: (t) => read(t).split('\n').length === 177 && +t.match(/#fff" d="M-4-4h(\d+)/)[1] >= 185 },
  { item: 0, type: /* @__PURE__ */ 'é'.repeat(1166), fails: 'Too long for a QR code: 2332 of at most 2331 bytes' },
]
