---
title: Keyboard and accessibility
description: Every key, what screen readers hear, touch screens, and what is left for you to do.
group: Reference
order: 20
---

## Keys

On Windows and Linux, ⌘ is Ctrl and ⇧ is Shift.

| Keys | What they do |
| --- | --- |
| ⌘K | Opens and closes the bar |
| ↑ ↓, or Ctrl+P and Ctrl+N | Move. In a grid, ← → move too |
| ⌘↑ ⌘↓ | First and last row |
| Page Up, Page Down | Move eight rows |
| ↵ | Runs the item |
| ⌘↵ | Runs the second action |
| ⌘. | Lists all actions |
| Tab | Asks the AI, or fills in the values of a command |
| ⌘⇧P | Pins the item |
| ⌘⇧C | Copies the item's link |
| ⇧↑ ⇧↓ | Marks rows, in lists that allow it |
| ⌘⇧A | Marks all rows |
| ⌘Z | Presses Undo while a message offers it |
| Backspace in an empty search box | Goes back one view |
| Esc | Goes back, then closes |

`hotkey` changes the first one. The others are fixed.

## What is built in

- A native dialog keeps the focus inside and the page behind it out of reach. When it closes, the focus returns to where it was.
- Screen readers hear a search box with a list, the selected row, its position, the number of results, and messages.
- Matched letters are bold and underlined, not only colored.
- Animations stop when the visitor asks for less motion. The selected row stays visible with forced colors.
- Text on the accent color is picked for contrast, unless you set `onAccent`.
- Labels are translated with the rest of the bar.

## Touch screens

Rows are taller, and hints for keys are hidden. A long press opens the actions of a row. The bar stays above the on-screen keyboard.

There is no key to open it, so add a [button](/docs#add-a-button) or `launcher: 'touch'`.

## Your part

- Give people a visible button. Many don't know the shortcut.
- Write titles that say what happens, such as "Delete project".
- When you set `bg`, `fg` and `onAccent`, check that the text is easy to read.
- Avoid shortcuts of one letter without `mod`. Speech input can trigger them by accident.
- Keep a normal way to reach everything. The bar is a second one.
