const PLACES = ['', 'left', 'right', 'number pad']
const MODIFIERS = [['Ctrl', 'ctrlKey', 'Control'], ['Alt', 'altKey', 'Alt'], ['Shift', 'shiftKey', 'Shift'], ['Meta', 'metaKey', 'Meta']]

function rows(e) {
  const name = e.key === ' ' ? 'Space' : e.key
  // A modifier pressed alone is not held together with itself.
  const held = MODIFIERS.filter(([, pressed, own]) => e[pressed] && e.key !== own).map(([m]) => m)
  const values = {
    'event.key': e.key,
    'event.code': e.code,
    'event.keyCode': String(e.keyCode),
    Together: held[0] && [...held, name].join('+'),
    'event.location': e.location && `${e.location}`,
  }
  return Object.entries(values)
    .filter(([, v]) => v)
    .map(([hint, copy]) => ({ id: hint, title: copy === ' ' ? '" " (a space)' : copy, subtitle: { 'event.keyCode': 'Old. The same as event.which', 'event.location': PLACES[e.location] }[hint], hint, copy }))
}

export default {
  id: 'keycode-inspector',
  title: 'Key Inspector',
  about: 'Press a key and see its key, code and keyCode for keyboard events.',
  icon: 'keyboard',
  tags: ['Developer'],
  items: [
    {
      title: 'Inspect Key Press',
      keywords: ['keycode', 'keydown', 'event', 'which', 'keyboard', 'javascript'],
      run: () => ({
        title: 'Key Inspector',
        placeholder: 'Press any key, then click a row to copy it',
        empty: 'Press any key. Press Esc twice to leave.',
        wait: 0,
        async *list(_, { signal }) {
          let show
          let last
          window.addEventListener(
            'keydown',
            (e) => {
              // The second Esc goes to the bar, which closes the view.
              if (e.key === 'Escape' && last === e.key) return
              last = e.key
              e.preventDefault()
              e.stopImmediatePropagation()
              show(rows(e))
            },
            { capture: true, signal },
          )
          signal.addEventListener('abort', () => show([]))
          yield []
          while (!signal.aborted) yield await new Promise((done) => (show = done))
        },
      }),
    },
  ],
}

export const demo = 'inspect key'
export const tests = [
  { item: 0, rows: 0, shows: 'Press any key' },
  {
    item: 0,
    then: [
      {
        before({ window }) {
          window.pressed = new window.KeyboardEvent('keydown', { key: 'K', code: 'KeyK', keyCode: 75, shiftKey: true, ctrlKey: true, cancelable: true })
          window.dispatchEvent(window.pressed)
        },
        wait: 1,
        rows: 4,
        first: 'K',
        shows: ['KeyK', '75', 'Ctrl+Shift+K'],
        check: ({ window }) => window.pressed.defaultPrevented,
      },
      { before: ({ window }) => void window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Shift', code: 'ShiftRight', keyCode: 16, location: 2, shiftKey: true })), wait: 1, shows: ['ShiftRight', 'right'], hides: 'Shift+' },
      { before: ({ window }) => void window.dispatchEvent(new window.KeyboardEvent('keydown', { key: ' ', code: 'Space', keyCode: 32 })), wait: 1, first: '" " (a space)' },
      { pick: 0, copies: ' ' },
    ],
  },
  {
    name: 'the second Esc reaches the bar',
    item: 0,
    then: {
      before({ window }) {
        const press = () => {
          const e = new window.KeyboardEvent('keydown', { key: 'Escape', cancelable: true })
          window.dispatchEvent(e)
          return e.defaultPrevented
        }
        window.escapes = [press(), press()].join()
      },
      check: ({ window }) => window.escapes === 'true,false' || window.escapes,
    },
  },
]
