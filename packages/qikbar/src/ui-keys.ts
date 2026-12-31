import { mac } from './hotkeys.js'

const names: Record<string, string> = mac
  ? { mod: '⌘', cmd: '⌘', meta: '⌘', ctrl: '⌃', alt: '⌥', shift: '⇧' }
  : { mod: 'Ctrl ', meta: 'Win ', cmd: 'Win ' }
const keys: Record<string, string> = { enter: '↵', backspace: '⌫', up: '↑', down: '↓', left: '←', right: '→' }
const big = (word: string) => word.slice(0, 1).toUpperCase() + word.slice(1)

/** `mod+shift+k` as people know it: `⌘⇧K` or `Ctrl Shift K`. */
export const label = (shortcut: string) =>
  `${shortcut}`.split(' ').map((combo) => {
    const mods = combo.toLowerCase().split('+')
    const key = mods.pop() || '+'
    return mods.map((mod) => names[mod] ?? big(mod) + ' ').join('') + (keys[key] ?? big(key))
  }).join(' ')
