let stop
const SIDES = ['Top', 'Right', 'Bottom', 'Left']

function start() {
  const layer = document.createElement('div')
  layer.style.cssText = 'position:fixed;z-index:2147483647;pointer-events:none;box-sizing:border-box'
  // Margin, border and padding are the borders of three boxes inside each other.
  const boxes = ['#fb923c88', '#facc1588', '#4ade8088'].reduce((all, color) => {
    const el = (all.at(-1) ?? layer).appendChild(document.createElement('div'))
    el.style.cssText = `width:100%;height:100%;box-sizing:border-box;border:0 solid ${color}`
    return [...all, el]
  }, [])
  boxes[2].style.backgroundColor = '#38bdf888'
  const label = layer.appendChild(document.createElement('div'))
  label.style.cssText = 'position:absolute;left:0;top:100%;margin-top:4px;padding:4px 8px;border-radius:4px;background:#111;color:#fff;font:12px/1.5 system-ui;white-space:pre'
  const over = ({ target: el }) => {
    if (!el.getBoundingClientRect) return
    const css = getComputedStyle(el)
    const { x, y, width, height } = el.getBoundingClientRect()
    const px = (name, end = '') => SIDES.map((side) => parseFloat(css[name + side + end]) || 0)
    const all = [px('margin'), px('border', 'Width'), px('padding')]
    // A negative margin has no size to draw.
    const [top, right, bottom, left] = all[0].map((v) => Math.max(0, v))
    Object.assign(layer.style, { left: x - left + 'px', top: y - top + 'px', width: width + left + right + 'px', height: height + top + bottom + 'px' })
    boxes.forEach((box, i) => (box.style.borderWidth = all[i].map((v) => Math.max(0, v) + 'px').join(' ')))
    const say = (name, v) => (v.some(Boolean) ? `\n${name} ${new Set(v).size > 1 ? v.map((n) => +n.toFixed(1)).join(' ') : +v[0].toFixed(1)}` : '')
    label.textContent = `${el.localName}${el.id && '#' + el.id}  ${+width.toFixed(1)} × ${+height.toFixed(1)}${say('margin', all[0])}${say('border', all[1])}${say('padding', all[2])}`
    // Put the label above when there is no room below.
    Object.assign(label.style, y + height + bottom > innerHeight - 90 ? { top: 'auto', bottom: y - top > 90 ? '100%' : 0 } : { top: '100%', bottom: 'auto' })
  }
  const end = (e) => {
    if (e.type === 'keydown' && e.key !== 'Escape') return
    e.preventDefault()
    e.stopPropagation()
    stop()
  }
  addEventListener('mouseover', over, true)
  addEventListener('click', end, true)
  addEventListener('keydown', end, true)
  document.documentElement.append(layer)
  stop = () => {
    layer.remove()
    removeEventListener('mouseover', over, true)
    removeEventListener('click', end, true)
    removeEventListener('keydown', end, true)
    stop = undefined
  }
}

export default {
  id: 'spacing-inspector',
  title: 'Spacing Inspector',
  about: 'Point at anything on the page to see its size, margin, border and padding.',
  icon: 'layers',
  tags: ['Page'],
  items: [
    {
      title: 'Inspect Spacing',
      keywords: ['box model', 'margin', 'padding', 'size', 'layout', 'css', 'measure'],
      run() {
        stop?.()
        start()
        return { toast: 'Point at an element. Click or Esc stops.' }
      },
    },
  ],
}

export const demo = 'inspect spacing'

const html = '<p id="a" style="margin: 0px 0px 16px; padding: 8px; border: 1px solid red">x</p>'
const send = (window, target, type, init) => target.dispatchEvent(new window[type === 'keydown' ? 'KeyboardEvent' : 'MouseEvent'](type, { bubbles: true, cancelable: true, ...init }))
const gone = ({ document }) => document.documentElement.children.length === 2
export const tests = [
  {
    html,
    item: 0,
    shows: 'Point at an element',
    check({ window, document }) {
      const p = document.querySelector('p')
      p.getBoundingClientRect = () => ({ x: 10, y: 20, width: 200, height: 40.25 })
      send(window, p, 'mouseover')
      const layer = document.documentElement.lastElementChild
      const want = 'p#a  200 × 40.3\nmargin 0 0 16 0\nborder 1\npadding 8'
      return (layer.textContent === want && layer.style.height === '56.25px' && layer.style.top === '20px') || layer.textContent
    },
    then: {
      check({ window, document }) {
        send(window, document.body, 'keydown', { key: 'a' })
        if (gone({ document })) return 'any key stops it'
        send(window, document.body, 'click')
        return gone({ document })
      },
    },
  },
  {
    html: '<b style="margin: -4px 0px 0px">x</b>',
    item: 0,
    check({ window, document }) {
      const b = document.querySelector('b')
      b.getBoundingClientRect = () => ({ x: 10, y: 20, width: 20, height: 10 })
      send(window, b, 'mouseover')
      const layer = document.documentElement.lastElementChild
      return (layer.textContent === 'b  20 × 10\nmargin -4 0 0 0' && layer.style.top === '20px') || layer.textContent
    },
  },
  { item: 0, check: ({ window, document }) => (send(window, document.body, 'keydown', { key: 'Escape' }), gone({ document })) },
]
