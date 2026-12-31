import { ink } from './ink'

const RED = '#C8142F'
/** Each layer: how it looks, what it is, and what lies in it. */
const LAYERS: [style: string, name: string, find: string][] = [
  ['background:repeating-linear-gradient(90deg,#4a6b3a 0 3px,#3c5a2f 3px 7px);color:#fff', 'Grass', 'You put the shovel in. Under the grass is the DOM, which is mostly roots.'],
  ['background:repeating-linear-gradient(100deg,#7a5a3c 0 9px,#6d4f34 9px 14px);color:#fff', 'Loose earth', 'A pin from a map widget. A worm made of divs. It has a worm in it, also made of divs.'],
  ['background:repeating-linear-gradient(170deg,#8c8078 0 6px,#7d726a 6px 9px);color:#fff', 'Jquerious', 'A whole dollar sign, 2006, in very good condition.'],
  ['background:repeating-linear-gradient(8deg,#b39b6d 0 5px,#a08a5f 5px 12px);color:#111', 'Tertiary tables', 'Tables in tables in tables. In the middle one, a transparent GIF, one pixel wide. You blow the dust off and lose it.'],
  ['background:repeating-linear-gradient(90deg,#33323a 0 14px,#2a2931 14px 17px);color:#fff', 'Bedrock', 'A <marquee>, turned to stone halfway across. Beside it a <blink>. You wait. You think you saw it.'],
  ['background:radial-gradient(circle at 30% 50%,#C8142F,#1a0508 60%);color:#fff', 'Something wet', 'The shovel comes back red. It is getting warm down here.'],
]
let deep = 0

export function dig() {
  const layer = LAYERS[deep++]
  if (layer) {
    const [style, name, find] = layer
    console.log(`%c ${name.padEnd(44)}%c${String(deep * 7).padStart(3)} m \n%c${find}`, `${style};font:700 15px/2.4 monospace;padding:7px 4px`, `background:#0A0A0A;color:#F2F1EF;font:15px/2.4 monospace;padding:7px 6px`, 'font:13px/2 monospace')
    return
  }
  deep = 0
  console.log('%c You struck ink. %c\nLook at the page.\n\nScratched into the last stone is a word that some doors knew, long ago.\nIt has no vowels, starts with x, and the bar still answers to it.', `background:${RED};color:#fff;font:700 24px/2 monospace;padding:6px 10px`, 'font:13px/1.8 monospace')
  ink('spring')
}
