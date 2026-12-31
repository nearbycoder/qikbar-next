let stop

/**
 * Scrolls until the end, or until the reader does anything. The speed is in pixels a second:
 * at 238 words a minute a line of 12 words takes 3 seconds, and is about 30 pixels high.
 */
function start(speed) {
  const events = new AbortController()
  const { scrollingElement: page } = document
  let y = page.scrollTop
  let last = performance.now()
  let frame
  const move = (now) => {
    // Kept apart, because browsers round the position of the page.
    y += ((now - last) * speed) / 1000
    last = now
    page.scrollTo({ top: y, behavior: 'instant' })
    if (y < page.scrollHeight - page.clientHeight) frame = requestAnimationFrame(move)
    else stop()
  }
  stop = () => {
    cancelAnimationFrame(frame)
    events.abort()
    stop = undefined
  }
  frame = requestAnimationFrame(move)
  for (const type of ['wheel', 'pointerdown', 'keydown']) addEventListener(type, () => stop?.(), { signal: events.signal, passive: true })
}

export default {
  id: 'page-scroll-auto',
  title: 'Auto Scroll',
  about: 'Scroll the page slowly by itself, so you can read without your hands.',
  icon: 'arrow-down',
  tags: ['Page'],
  items: [
    {
      title: 'Auto Scroll',
      keywords: ['teleprompter', 'automatic', 'hands free', 'read'],
      args: [{ name: 'speed', options: [{ title: 'Reading speed', value: '12' }, { title: 'Slow', value: '7' }, { title: 'Fast', value: '40' }, { title: 'Very fast', value: '200' }], optional: true }],
      run(ctx) {
        const { scrollHeight, clientHeight } = document.scrollingElement
        if (scrollHeight <= clientHeight) throw new Error('There is nothing to scroll on this page')
        stop?.()
        ctx.close()
        start(+ctx.args.speed || 12)
        ctx.toast('Scrolling. Click or press a key to stop.')
      },
    },
  ],
}

export const demo = 'auto scroll'

const before = ({ document }) => {
  const page = document.scrollingElement
  Object.defineProperties(page, { scrollHeight: { value: 1000 }, clientHeight: { value: 900 } })
  page.scrollTo = ({ top }) => (page.scrollTop = top)
}
const near = (value, want) => Math.abs(value - want) < 2 || `at ${value}`
export const tests = [
  {
    before,
    item: 0,
    wait: 1000,
    shows: 'Scrolling',
    check: ({ document }) => near(document.scrollingElement.scrollTop, 12),
    then: [
      { before: ({ window }) => window.dispatchEvent(new window.Event('wheel')), wait: 1000, check: ({ document }) => near(document.scrollingElement.scrollTop, 12) },
    ],
  },
  { before, item: 0, args: { speed: '200' }, wait: 2000, check: ({ document }) => near(document.scrollingElement.scrollTop, 101) },
  { html: '<p>Short</p>', item: 0, fails: 'nothing to scroll' },
]
