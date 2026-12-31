/** Shortcut matching. Boot code: keep it small. */

export const mac = typeof navigator != 'undefined' && /Mac|iP/.test(navigator.platform)

const names: Record<string, string> = { esc: 'escape', space: ' ', return: 'enter', del: 'delete' }

/** Does this key event match one combo such as `mod+shift+k`? */
export function hit(e: KeyboardEvent, combo: string): boolean {
  const mods = combo.toLowerCase().split('+')
  const key = mods.pop() || '+'
  const has = (mod: string) => mods.includes(mod)
  const typed = e.key.toLowerCase().replace('arrow', '')
  // On other layouts, with ⌥ or with ⇧+digit the typed character differs, so the physical key counts unless it types a Latin letter.
  const code = /^(?:Key|Digit)(.)$/.exec(e.code)?.[1]!.toLowerCase()
  return (
    e.metaKey == (has('meta') || has('cmd') || (mac && has('mod'))) &&
    e.ctrlKey == (has('ctrl') || (!mac && has('mod'))) &&
    e.altKey == has('alt') &&
    // "?" needs ⇧ on most layouts, so ⇧ only counts for letters, digits and named keys.
    (e.shiftKey == has('shift') || /^[^a-z\d]$/.test(key)) &&
    (typed == (names[key] || key) || (code == key && !/^[a-z]$/.test(typed)))
  )
}

let log: KeyboardEvent[] = []
/** Where the last key was typed. The event itself forgets it. */
let el: HTMLElement | undefined

/** Remember a key press, for sequences such as `g s`. */
export function press(e: KeyboardEvent) {
  // Two bars on a page both see it.
  if (e == log.at(-1) || /^(Shift|Meta|Control|Alt)/.test(e.key)) return
  if (log.length && e.timeStamp - log.at(-1)!.timeStamp > 900) log = []
  log = [...log, e].slice(-4)
  el = e.composedPath()[0] as HTMLElement
}

/** Did the last key press complete this shortcut? Shortcuts without a modifier are ignored while typing. */
export function pressed(shortcut: string): boolean {
  // Extensions and JSON may bring anything.
  const combos = `${shortcut}`.trim().split(/\s+/)
  const last = log.slice(-combos.length)
  if (last.length < combos.length || (!/(mod|ctrl|alt|meta|cmd)\+/i.test(shortcut) && (el?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el?.tagName!)))) return false
  return combos.every((combo, i) => hit(last[i]!, combo)) && !!(log = [])
}
