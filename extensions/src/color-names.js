const NAMES =
  'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkturquoise darkviolet deeppink deepskyblue dimgray dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightpink lightsalmon lightseagreen lightskyblue lightslategray lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen'.split(' ')

/** The browser knows what the names mean. Returns sRGB from 0 to 1, or undefined for what is not a color. */
function read(colors) {
  const box = document.createElement('p')
  for (const c of colors) box.appendChild(document.createElement('i')).style.color = `color-mix(in srgb, ${c}, ${c})`
  document.body.append(box)
  const found = [...box.children].map((el) => /^color\(srgb (\S+) (\S+) ([^ )]+)/.exec(getComputedStyle(el).color)?.slice(1).map(Number))
  box.remove()
  return found
}

/** OKLab, where distance is close to what people see. */
function lab(rgb) {
  const [r, g, b] = rgb.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}

function list(query) {
  const text = query.trim().toLowerCase().replace(/^(?=([\da-f]{3}){1,2}$)/, '#')
  const word = text.replace(/ /g, '').replace('grey', 'gray')
  const [own, ...all] = read([text, ...NAMES])
  const rows = NAMES.flatMap((title, i) => {
    if (!all[i]) return []
    const hex = '#' + all[i].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')
    const icon = `<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="${hex}" stroke="#8888"/></svg>`
    return { title, hint: hex, icon, copy: title, rgb: all[i], actions: [{ title: 'Copy Hex', icon: 'hash', run: () => ({ copy: hex }) }] }
  })
  const named = rows.filter((r) => r.title.includes(word))
  if (own && !named[0]) {
    const target = lab(own)
    for (const r of rows) r.away = Math.hypot(...lab(r.rgb).map((v, i) => v - target[i]))
    named.push(...rows.sort((a, b) => a.away - b.away).slice(0, 8))
    for (const r of named) r.subtitle = r.away < 0.0005 ? 'Exact match' : ''
  }
  return named.map(({ rgb, away, ...row }) => row)
}

export default {
  id: 'color-names',
  title: 'CSS Color Names',
  about: 'Find the named CSS color closest to yours, or browse all of them.',
  icon: 'tag',
  tags: ['Design'],
  items: [
    {
      title: 'Find CSS Color Name',
      keywords: ['named', 'nearest', 'closest', 'hex', 'colour', 'what color', 'tomato', 'rebeccapurple'],
      run: () => ({
        title: 'CSS Color Names',
        placeholder: 'A color such as #22d3ee, or part of a name',
        empty: 'No color with that name. Type a hex color to find the closest one.',
        wait: 0,
        list,
      }),
    },
  ],
}

export const demo = 'css color name'

/** happy-dom does not know color-mix(), so this answers for the browser, with a few of the names. */
const before = ({ window }) => {
  const asked = []
  const known = { aqua: '0 1 1', cyan: '0 1 1', gray: '0.501961 0.501961 0.501961', tomato: '1 0.388235 0.278431', coral: '1 0.498039 0.313725', orangered: '1 0.270588 0', red: '1 0 0', darkred: '0.545098 0 0', '#ff6448': '1 0.392157 0.282353', '#0ff': '0 1 1', 'rgb(255 0 0)': '1 0 0' }
  Object.defineProperty(window.CSSStyleDeclaration.prototype, 'color', { configurable: true, set: (v) => void asked.push(v.slice(19, -1).split(', ')[0]) })
  Object.assign(window, {
    getComputedStyle(el) {
      const all = [...el.parentNode.children]
      const rgb = known[asked.at(all.indexOf(el) - all.length)]
      return { color: rgb ? `color(srgb ${rgb})` : 'rgb(0, 0, 0)' }
    },
  })
}
export const tests = [
  { before, item: 0, rows: 8, then: { type: 'blurple', rows: 0, shows: 'No color with that name' } },
  { before, item: 0, type: '#ff6448', rows: 8, first: 'tomato', shows: '#ff6347', hides: 'Exact', then: { pick: 0, copies: 'tomato' } },
  { before, item: 0, type: 'rgb(255 0 0)', first: 'red', shows: 'Exact match' },
  { before, item: 0, type: '0ff', first: 'aqua', shows: 'cyan' },
  { before, item: 0, type: 'dark red', rows: 1, action: 'Copy Hex', copies: '#8b0000' },
  { before, item: 0, type: 'grey', rows: 1, first: 'gray' },
]
