// Symbol, name, other words
const SYMBOLS = `⌃ Control|ctrl mac
⌥ Option|alt mac
⇧ Shift|
⌘ Command|cmd mac meta
⊞ Windows key|win super
⎇ Alternate|alt
🌐 Globe or Fn|function mac
⇪ Caps Lock|
↩ Return|enter mac
⏎ Enter|return
⌤ Enter on the number pad|mac
⌫ Delete backward|backspace
⌦ Delete forward|del
⇥ Tab|
⇤ Tab back|shift
⎋ Escape|esc
␣ Space|spacebar
← Left|arrow
→ Right|arrow
↑ Up|arrow
↓ Down|arrow
⇞ Page Up|pgup
⇟ Page Down|pgdn
↖ Home|start
↘ End|
⌧ Clear|mac
⏏ Eject|
⎙ Print Screen|prtsc
☰ Menu|context
⌨ Keyboard|
⏯ Play and pause|media
⏮ Previous track|media
⏭ Next track|media
🔇 Mute|sound volume
🔆 Brightness|screen`
const KEYS = { ctrl: '⌃', control: '⌃', alt: '⌥', option: '⌥', opt: '⌥', shift: '⇧', cmd: '⌘', command: '⌘', meta: '⌘', mod: '⌘', enter: '↩', return: '↩', backspace: '⌫', delete: '⌫', del: '⌦', tab: '⇥', esc: '⎋', escape: '⎋', space: '␣', left: '←', right: '→', up: '↑', down: '↓', pageup: '⇞', pagedown: '⇟', home: '↖', end: '↘' }
const ORDER = '⌃⌥⇧⌘'

/** ctrl+shift+k the way Apple writes it: modifiers in a fixed order, then the key. */
function shortcut(text) {
  const keys = text.toLowerCase().split(/\s*\+\s*/)
  const symbols = keys.map((k) => KEYS[k] ?? (/^(\S|f\d\d?)$/.test(k) ? k.toUpperCase() : ''))
  if (keys.length < 2 || symbols.includes('')) return []
  const held = symbols.slice(0, -1).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b))
  return held.every((s) => ORDER.includes(s)) ? [held.join('') + symbols.at(-1)] : []
}

export default {
  id: 'keyboard-symbols',
  title: 'Keyboard Symbols',
  about: 'Copy key symbols such as ⌘, ⇧ and ↩, or turn cmd+shift+k into ⇧⌘K.',
  icon: 'keyboard',
  tags: ['Developer'],
  items: [
    {
      title: 'Keyboard Symbols',
      keywords: ['command key', 'option', 'shift', 'mac', 'windows', 'glyph', 'shortcut', 'arrow'],
      run: () => ({
        title: 'Keyboard Symbols',
        placeholder: 'Key, or a shortcut such as cmd+shift+k',
        empty: 'No symbol for that key',
        wait: 0,
        list: (query) => [
          ...shortcut(query.trim()).map((s) => ({ id: 'shortcut', title: s, subtitle: 'Shortcut in Apple’s order', copy: s, icon: 'command' })),
          ...SYMBOLS.split('\n')
            .filter((line) => line.toLowerCase().includes(query.trim().toLowerCase()))
            .map((line) => {
              const [symbol, title] = line.split('|')[0].split(/ (.+)/)
              const code = `&#x${symbol.codePointAt().toString(16)};`
              return { title, icon: symbol, hint: symbol, copy: symbol, actions: [{ title: 'Copy HTML Code', icon: 'code', run: () => ({ copy: code, toast: `Copied ${code}` }) }] }
            }),
        ],
      }),
    },
  ],
}

export const demo = 'keyboard symbols'
export const tests = [
  { item: 0, rows: 35, first: 'Control' },
  { item: 0, type: 'cmd', rows: 1, then: { pick: 0, copies: '⌘' } },
  { item: 0, type: 'cmd + shift+k', first: '⇧⌘K', then: { pick: 0, copies: '⇧⌘K' } },
  { item: 0, type: 'ctrl+alt+delete', first: '⌃⌥⌫' },
  { item: 0, type: 'backspace', then: { action: 'HTML', copies: '&#x232b;' } },
  { item: 0, type: 'cmd+banana', rows: 0, shows: 'No symbol for that key' },
]
