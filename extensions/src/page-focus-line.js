/** Stops the ruler that is on. */
let stop

function start(height) {
  const bar = document.createElement('div')
  // One huge shadow darkens everything but the bar.
  bar.style.cssText = `position:fixed;inset:35% 0 auto;height:${height}em;font-size:16px;pointer-events:none;z-index:2147483647;box-shadow:0 0 0 200vmax #000a`
  document.body.append(bar)
  const events = new AbortController()
  stop = () => {
    bar.remove()
    events.abort()
    stop = undefined
  }
  const { signal } = events
  addEventListener('pointermove', (e) => (bar.style.top = `calc(${e.clientY}px - ${height / 2}em)`), { signal, passive: true })
  addEventListener('keydown', (e) => e.key === 'Escape' && stop?.(), { signal })
}

export default {
  id: 'page-focus-line',
  title: 'Reading Ruler',
  about: 'Dim the page except for a band that follows your pointer.',
  icon: 'eye',
  tags: ['Page'],
  items: [
    {
      title: 'Reading Ruler',
      keywords: ['focus line', 'dyslexia', 'dim', 'highlight line', 'concentrate', 'read'],
      args: [{ name: 'lines', options: [{ title: 'Three lines', value: '5' }, { title: 'One line', value: '2.2' }, { title: 'A paragraph', value: '12' }], optional: true }],
      run({ args }) {
        if (stop) return stop(), { toast: 'Reading ruler off' }
        start(args.lines)
        return { toast: 'Reading ruler on. Press Esc to stop.' }
      },
    },
  ],
}

export const demo = 'reading ruler'

const bar = ({ document }) => document.querySelector('[style*=vmax]')
const event = (window, name, props) => window.dispatchEvent(Object.assign(new window.Event(name), props))
export const tests = [
  {
    item: 0,
    shows: 'Reading ruler on',
    check(page) {
      event(page.window, 'pointermove', { clientY: 300 })
      return bar(page).style.top === 'calc(300px - 2.5em)'
    },
    then: { item: 0, shows: 'ruler off', check: (page) => !bar(page) },
  },
  {
    item: 0,
    args: { lines: '12' },
    check(page) {
      const { height } = bar(page).style
      event(page.window, 'keydown', { key: 'Escape' })
      return height === '12em' && !bar(page)
    },
  },
]
