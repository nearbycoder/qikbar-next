/** Red, green, blue and opacity as bytes. The browser reads every CSS color that is not hex. */
function parse(text) {
  const hex = text.match(/^#?([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i)?.[1]
  if (hex) return ((hex[4] ? hex : hex.replace(/./g, '$&$&')) + 'ff').match(/../g).slice(0, 4).map((c) => parseInt(c, 16))
  const el = document.body.appendChild(document.createElement('i'))
  el.style.color = `color-mix(in srgb, ${text}, ${text})`
  const found = /^color\(srgb (\S+) (\S+) ([^ )]+)(?: \/ ([^)]+))?/.exec(getComputedStyle(el).color)
  el.remove()
  return found?.slice(1).map((v = 1) => Math.round(255 * Math.min(1, Math.max(0, +v || 0))))
}

function rows(text) {
  const rgba = text && parse(text)
  if (!rgba) return []
  const [r, g, b, a] = rgba.map((v) => (v / 255).toFixed(3))
  const solid = rgba[3] === 255
  const [red, green, blue, alpha] = rgba.map((v) => v.toString(16).padStart(2, '0').toUpperCase())
  const hex = red + green + blue
  const bytes = (solid ? rgba.slice(0, 3) : rgba).join(', ')
  const icon = `<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#${hex}${alpha}" stroke="#8888"/></svg>`
  return Object.entries({
    SwiftUI: `Color(red: ${r}, green: ${g}, blue: ${b}${solid ? '' : `, opacity: ${a}`})`,
    UIKit: `UIColor(red: ${r}, green: ${g}, blue: ${b}, alpha: ${solid ? 1 : a})`,
    'Jetpack Compose': `Color(0x${alpha}${hex})`,
    'Android XML': `<color name="brand">#${alpha}${hex}</color>`,
    Flutter: `Color(0x${alpha}${hex})`,
    Unity: `new Color32(${rgba.join(', ')})`,
    '.NET MAUI': `Color.FromRgb${solid ? '' : 'a'}(${bytes})`,
    'Java AWT': `new Color(${bytes})`,
    Qt: `QColor(${bytes})`,
    'Integer, without opacity': String(parseInt(hex, 16)),
  }).map(([hint, title]) => ({ id: hint, title, hint, keywords: [hint], icon, copy: title }))
}

export default {
  id: 'native-colors',
  title: 'Colors for Native Apps',
  about: 'Turn a CSS color into code for SwiftUI, UIKit, Android, Flutter, Unity and more.',
  icon: 'phone',
  tags: ['Design'],
  items: [
    {
      title: 'Convert Color to App Code',
      keywords: ['swift', 'swiftui', 'uicolor', 'ios', 'android', 'kotlin', 'compose', 'flutter', 'unity', 'maui', 'java', 'qt', 'hex', 'colour'],
      run: () => ({
        title: 'Colors for Native Apps',
        placeholder: '#22d3ee, teal, rgb(…) or oklch(…)',
        empty: 'Type a CSS color, such as #22d3ee or teal',
        wait: 0,
        list: (query) => rows(query.trim()),
      }),
    },
  ],
}

export const demo = 'convert color to app code'
/** happy-dom does not know color-mix(), so this answers for the browser. */
const browser = ({ window }) => {
  let asked
  Object.defineProperty(window.CSSStyleDeclaration.prototype, 'color', { configurable: true, set: (v) => void (asked = v) })
  Object.assign(window, { getComputedStyle: () => ({ color: /tomato/.test(asked) ? 'color(srgb 1 0.388235 0.278431)' : /none/.test(asked) ? 'color(srgb none 0 0 / 0.5)' : 'rgb(0, 0, 0)' }) })
}
export const tests = [
  { item: 0, rows: 0, shows: 'Type a CSS color' },
  {
    item: 0,
    type: '#22d3ee',
    preview: true,
    rows: 10,
    shows: ['Color(red: 0.133, green: 0.827, blue: 0.933)', 'Color(0xFF22D3EE)', '#FF22D3EE', 'new Color32(34, 211, 238, 255)', '2282478'],
    then: { pick: 'UIColor', copies: 'UIColor(red: 0.133, green: 0.827, blue: 0.933, alpha: 1)' },
  },
  { item: 0, type: 'fff', first: 'Color(red: 1.000, green: 1.000, blue: 1.000)', shows: '16777215' },
  { before: browser, item: 0, type: 'tomato', shows: ['Color(0xFFFF6347)', 'QColor(255, 99, 71)'] },
  { before: browser, item: 0, type: 'reddish', rows: 0 },
  // Opacity goes last in most languages, and first in 0xAARRGGBB. 0x80 is 128, and 128 ÷ 255 = 0.502.
  { item: 0, type: '#22d3ee80', shows: ['blue: 0.933, opacity: 0.502)', 'alpha: 0.502)', 'Color(0x8022D3EE)', '#8022D3EE', 'new Color32(34, 211, 238, 128)', 'Color.FromRgba(34, 211, 238, 128)', 'QColor(34, 211, 238, 128)'] },
  { item: 0, type: '#0f08', shows: ['Color(0x8800FF00)', '65280'] },
  { before: browser, item: 0, type: 'rgb(none 0 0 / 50%)', shows: 'Color(0x80000000)' },
  { item: 0, type: '#12345', rows: 0 },
]
