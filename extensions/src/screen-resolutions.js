const SCREENS = `HD, 720p|1280 720|television
Laptop HD, WXGA|1366 768|cheap
Steam Deck|1280 800|handheld console
Laptop HD+|1600 900|
Full HD, 1080p|1920 1080|fhd television monitor
WUXGA|1920 1200|laptop
2K cinema (DCI)|2048 1080|film
QHD, 1440p|2560 1440|wqhd 2k monitor
WQXGA|2560 1600|laptop
4K UHD, 2160p|3840 2160|television monitor
4K cinema (DCI)|4096 2160|film
5K|5120 2880|apple studio display imac
6K|6016 3384|apple pro display xdr
8K UHD|7680 4320|television
Ultrawide Full HD|2560 1080|uwfhd 21:9
Ultrawide QHD|3440 1440|uwqhd 21:9
Super ultrawide QHD|5120 1440|dqhd 32:9
MacBook Air 13″ (M2 and later)|2560 1664|apple notch
MacBook Air 15″|2880 1864|apple notch
MacBook Pro 14″|3024 1964|apple notch
MacBook Pro 16″|3456 2234|apple notch
iMac 24″|4480 2520|apple 4.5k
VGA|640 480|old 480p
XGA|1024 768|old projector
SXGA|1280 1024|old monitor`
const gcd = (a, b) => (b ? gcd(b, a % b) : a)

function row(title, w, h, inches) {
  const d = gcd(w, h)
  const [a, b] = [w / d, h / d]
  // 8:5 is known as 16:10, and 683:384 says less than 1.78:1.
  const ratio = a === 8 && b === 5 ? '16:10' : b > 20 ? `${(w / h).toFixed(2)}:1` : `${a}:${b}`
  const facts = [ratio, `${((w * h) / 1e6).toFixed(1)} megapixels`, inches && `${Math.round(Math.hypot(w, h) / inches)} pixels per inch`]
  return { id: title + w, title, subtitle: facts.filter(Boolean).join(' · '), hint: `${w} × ${h}`, copy: `${w}x${h}`, icon: 'monitor' }
}

const FORMAT = /^(\d{3,5})\s*[x×*]\s*(\d{3,5})(?:\s+(\d{1,3}(?:\.\d+)?)\s*(?:["″]|in|inch|inches)?)?$/i

export default {
  id: 'screen-resolutions',
  title: 'Screen Resolutions',
  about: 'Look up screen resolutions by name, or type one to get its ratio and sharpness.',
  icon: 'monitor',
  tags: ['Design'],
  items: [
    {
      title: 'Screen Resolutions',
      keywords: ['display', 'monitor', '4k', '1080p', '1440p', 'ppi', 'dpi', 'megapixels', 'macbook'],
      run: () => ({
        title: 'Screen Resolutions',
        placeholder: 'Name, or a size such as 2560x1440 27"',
        empty: 'Type a name such as 4K, or a size such as 2560x1440 27"',
        wait: 0,
        list(query) {
          const q = query.trim().toLowerCase()
          const [, w, h, inches] = q.match(FORMAT) ?? []
          const all = SCREENS.split('\n').map((line) => {
            const [title, size, words] = line.split('|')
            const [x, y] = size.split(' ').map(Number)
            return { ...row(title, x, y, inches), keywords: [words] }
          })
          if (w) {
            const known = all.filter((r) => r.copy === `${w}x${h}`)
            return known[0] ? known : [row('Custom size', +w, +h, inches)]
          }
          // screen.width is in CSS pixels, so it is multiplied by the zoom and the scale of the screen.
          const own = !q && screen.width ? [{ ...row('This screen', Math.round(screen.width * devicePixelRatio), Math.round(screen.height * devicePixelRatio)), section: 'Yours, if the page zoom is 100%' }] : []
          return [...own, ...all.filter((r) => q.split(/\s+/).every((word) => `${r.title} ${r.subtitle} ${r.copy} ${r.keywords}`.toLowerCase().includes(word))).map((r) => ({ ...r, section: own[0] && 'All' }))]
        },
      }),
    },
  ],
}

export const demo = 'screen resolutions'
export const tests = [
  { item: 0, type: '4k', min: 2, first: '4K UHD, 2160p', shows: ['3840 × 2160', '16:9 · 8.3 megapixels'], then: { pick: 0, copies: '3840x2160' } },
  { item: 0, type: '2560x1440 27"', rows: 1, first: 'QHD, 1440p', shows: '109 pixels per inch' },
  { item: 0, type: '1920 x 1200', shows: '16:10 · 2.3 megapixels' },
  { item: 0, type: '1366x768', shows: '1.78:1' },
  { item: 0, type: '3000x2000', rows: 1, first: 'Custom size', shows: '3:2 · 6.0 megapixels' },
  { item: 0, min: 25 },
  { item: 0, type: 'gameboy', rows: 0, shows: 'Type a name such as 4K' },
  { item: 0, type: 'monitor', preview: true, rows: 4, first: 'Full HD, 1080p', shows: ['QHD, 1440p', '3840 × 2160'] },
]
