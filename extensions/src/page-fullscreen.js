export default {
  id: 'page-fullscreen',
  title: 'Full Screen',
  about: 'Show the page on the whole screen, and leave full screen again.',
  icon: 'monitor',
  tags: ['Page'],
  items: [
    {
      title: 'Toggle Full Screen',
      keywords: ['fullscreen', 'f11', 'maximize', 'presentation', 'kiosk'],
      async run() {
        if (document.fullscreenElement) return document.exitFullscreen()
        try {
          await document.documentElement.requestFullscreen()
        } catch {
          // Also when it is missing: phones by Apple have it for videos only.
          throw new Error('This browser or page does not allow full screen')
        }
        return { toast: 'Press Esc to leave full screen' }
      },
    },
  ],
}

export const demo = 'full screen'

const before = ({ document }) => {
  let on = null
  Object.defineProperty(document, 'fullscreenElement', { get: () => on })
  document.documentElement.requestFullscreen = async () => void (on = document.documentElement)
  document.exitFullscreen = async () => void (on = null)
}
export const tests = [
  {
    before,
    item: 0,
    shows: 'Press Esc',
    check: ({ document }) => document.fullscreenElement === document.documentElement,
    then: { item: 0, closed: true, check: ({ document }) => !document.fullscreenElement },
  },
  { item: 0, fails: 'does not allow full screen' },
]
