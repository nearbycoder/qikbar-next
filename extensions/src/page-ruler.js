let stop

function start() {
  const layer = document.createElement('div')
  const box = layer.appendChild(document.createElement('div'))
  const label = layer.appendChild(document.createElement('div'))
  layer.style.cssText = 'position:fixed;inset:0;z-index:2147483647;cursor:crosshair'
  box.style.cssText = 'position:absolute;box-sizing:border-box;border:1px solid #f43f5e;background:#f43f5e33'
  label.style.cssText = 'position:absolute;padding:4px 8px;border-radius:4px;background:#111;color:#fff;font:13px/1.4 system-ui;white-space:nowrap;pointer-events:none'
  label.textContent = 'Click two points. Esc stops.'
  let from
  const move = ({ clientX: x, clientY: y }) => {
    // Keep the label on the screen.
    Object.assign(label.style, { left: Math.min(x + 14, innerWidth - 230) + 'px', top: Math.min(y + 14, innerHeight - 40) + 'px' })
    if (!from) return
    const [w, h] = [Math.abs(x - from.x), Math.abs(y - from.y)]
    Object.assign(box.style, { left: Math.min(x, from.x) + 'px', top: Math.min(y, from.y) + 'px', width: w + 'px', height: h + 'px' })
    label.textContent = `${+w.toFixed(1)} × ${+h.toFixed(1)} px, ${Math.hypot(w, h).toFixed(1)} px apart`
  }
  layer.addEventListener('pointermove', move)
  layer.addEventListener('click', (e) => {
    const { clientX: x, clientY: y } = e
    // The second click leaves the box where it is, until the next one starts anew.
    from = from ? undefined : { x, y }
    if (from) move(e)
  })
  const key = (e) => e.key === 'Escape' && stop()
  addEventListener('keydown', key, true)
  document.documentElement.append(layer)
  stop = () => {
    layer.remove()
    removeEventListener('keydown', key, true)
    stop = undefined
  }
}

export default {
  id: 'page-ruler',
  title: 'Page Ruler',
  about: 'Click two points on the page to measure the distance in pixels.',
  icon: 'ruler',
  tags: ['Page'],
  items: [
    {
      title: 'Measure on Page',
      keywords: ['ruler', 'distance', 'pixels', 'width', 'height', 'size', 'inspect'],
      run: () => (stop ? stop() : start()),
    },
  ],
}

export const demo = 'measure on page'

const at = (window, type, x, y) => window.document.documentElement.lastElementChild.dispatchEvent(new window.MouseEvent(type, { clientX: x, clientY: y }))
const says = (document) => document.documentElement.lastElementChild.textContent
const hint = 'Click two points. Esc stops.'
export const tests = [
  {
    item: 0,
    closed: true,
    check({ window, document }) {
      const seen = [says(document)]
      at(window, 'pointermove', 5, 5)
      at(window, 'click', 100, 50)
      at(window, 'pointermove', 60, 80)
      seen.push(says(document))
      at(window, 'click', 60, 80)
      at(window, 'pointermove', 500, 500)
      seen.push(says(document))
      at(window, 'click', 200, 200)
      seen.push(says(document))
      const want = [hint, '40 × 30 px, 50.0 px apart', '40 × 30 px, 50.0 px apart', '0 × 0 px, 0.0 px apart']
      return seen.join('|') === want.join('|') || seen.join('|')
    },
    then: {
      check({ window, document }) {
        window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' }))
        return says(document) !== hint && document.documentElement.children.length === 2
      },
    },
  },
  { item: 0, check: ({ document }) => says(document) === hint, then: { item: 0, check: ({ document }) => document.documentElement.children.length === 2 } },
]
