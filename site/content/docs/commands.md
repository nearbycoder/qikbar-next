---
title: Commands
description: What an item can do, how to ask for values, and how to undo.
group: Guides
order: 5
---

Everything in the bar is an item: an object with a `title` and something to do.

```ts
import { qikbar } from '@qikbar/qikbar'

qikbar({
  items: [
    { title: 'Billing', href: '/settings/billing', icon: 'card', section: 'Settings', keywords: ['invoice', 'plan'] },
    { title: 'Print this page', icon: 'printer', shortcut: 'mod+shift+u', run: () => print() },
    { title: 'Copy support address', icon: 'copy', copy: 'support@example.com' },
  ],
})
```

| Field | What it does |
| --- | --- |
| `href` | Opens a page. Your own pages go through `navigate`; other sites open in a new tab |
| `run` | Runs your code |
| `copy` | Copies this text |
| `subtitle`, `hint` | Text after the title, and at the end of the row |
| `icon` | A [built-in name](/docs/api#icons), an image address, `<svg>` markup you trust, or an emoji |
| `keywords` | Words people may type that the title lacks |
| `section` | The heading above the item |
| `shortcut` | Runs the item while the bar is closed |
| `args` | [Values to ask for](#ask-for-values) first |
| `actions` | [More to do with it](#more-actions) |
| `when` | Hides the item unless this function returns true |
| `quiet` | Shows it only in search results |
| `boost` | Ranks it higher, from 0 to 1 |
| `id` | Keeps pins, aliases and recents when the title changes, and names it in [analytics](/docs/production#analytics) |

## What happens after run

| `run` returns | The bar |
| --- | --- |
| nothing | closes |
| `false` | stays open |
| `{ copy: 'text' }` | copies the text, says so and closes |
| `{ toast: 'Done' }` | shows the message and closes |
| a string | opens it as Markdown |
| a [view](/docs/views) | opens the view |

When `run` throws, the visitor sees the error's message. Write it for them.

## Ask for values

`args` asks for values in the search box. They arrive as text:

```ts
import type { Item } from '@qikbar/qikbar'

export const refund: Item = {
  title: 'Refund payment',
  icon: 'dollar',
  args: [
    { name: 'id', placeholder: 'Payment number' },
    { name: 'reason', options: ['Duplicate', 'Fraud', 'Other'] },
  ],
  async run({ args, confirm }) {
    const sure = await confirm({ title: `Refund payment ${args.id}?`, yes: 'Refund', danger: true })
    if (!sure) return false
    const res = await fetch('/api/refunds', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(args),
    })
    if (!res.ok) throw new Error('The refund failed. Check the payment number.')
    return { toast: 'Refunded' }
  },
}
```

A `type` of `number`, `date` or `password` changes the field. For more than two or three values, open a [form](/docs/views#form).

## The context

`run` gets everything it needs to talk to the visitor:

| Name | What it does |
| --- | --- |
| `args` | The values asked for |
| `toast` | Shows a message, with an Undo or another button if you like |
| `confirm` | Asks a yes or no question |
| `copy` | Copies text |
| `go` | Follows a link |
| `push`, `render`, `pop` | Opens a view, replaces it, goes back |
| `setQuery` | Changes the search text |
| `selection` | Text that was selected on the page when the bar opened |
| `store` | Saves values in the visitor's browser |
| `ask` | One answer from your [AI](/docs/ai) as text |
| `signal` | Aborts when the view closes or the search text changes. Pass it to `fetch` |

The [reference](/docs/api#context) has the types.

## Undo

Undo is better than a question. It adds a button to the message, and ⌘Z presses it:

```ts
import type { Item } from '@qikbar/qikbar'

async function archive(id: number, archived: boolean) {
  const res = await fetch(`/api/projects/${id}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ archived }),
  })
  if (!res.ok) throw new Error('That didn’t work. Try again.')
}

export const archiveProject: Item = {
  title: 'Archive project',
  icon: 'trash',
  async run({ toast }) {
    await archive(12, true)
    toast({ title: 'Project archived', kind: 'ok', undo: () => archive(12, false) })
  },
}
```

For work that takes a while, show `kind: 'busy'` and call `update` on what `toast` returns.

## More actions

```ts
import type { Item } from '@qikbar/qikbar'

export const project: Item = {
  title: 'Website redesign',
  href: '/projects/12',
  actions: [
    { title: 'Copy number', icon: 'hash', shortcut: 'mod+shift+h', run: () => ({ copy: '12' }) },
    {
      title: 'Delete',
      icon: 'trash',
      danger: true,
      async run() {
        const res = await fetch('/api/projects/12', { method: 'DELETE' })
        if (!res.ok) throw new Error('The project could not be deleted. Try again.')
        return { toast: 'Deleted' }
      },
    },
  ],
}
```

↵ runs the item, ⌘↵ the second action, and ⌘. lists all of them. An item with `href` always has two more: open in a new tab, which comes second, and copy the link. Shortcuts of actions work while the item is selected.

## Shortcuts

`mod` is ⌘ on Apple devices and Ctrl elsewhere. Join keys with `+`, and separate keys pressed in a row with a space: `mod+shift+l`, `g s`, `?`. Shortcuts without a modifier are ignored while someone types in a field. `shortcuts: false` turns all of them off.

Browsers keep some keys for themselves, such as ⌘T, ⌘N and ⌘W.

## Show what someone may do

`when` is checked each time the bar opens:

```ts
import { qikbar } from '@qikbar/qikbar'

const user = { role: 'member' }

qikbar({
  items: [{ title: 'Manage team', href: '/team', icon: 'users', when: () => user.role == 'admin' }],
})
```

It only hides the item. Your server must check the permission too.

## Change items later

```ts
import { qikbar } from '@qikbar/qikbar'

const bar = qikbar()

const remove = bar.add({ title: 'Save draft', icon: 'save', run: () => ({ toast: 'Saved' }) })
remove()

bar.set({ items: [{ title: 'Home', href: '/', icon: 'home' }] })
```

`add` adds to what is there and returns a function that takes it out. `set` replaces the options you name.

## From your HTML

`index: true` makes items from the links in `nav`, `header` and `aside`, and finds headings with an `id` when someone searches. A selector such as `'main a'` reads other links. The script tag does this by default; with the package you turn it on.

Then any element can be an item, and `data-qikbar-ignore` leaves links out:

```html
<button data-qikbar="Print this page" data-qikbar-icon="printer" data-qikbar-section="Page" onclick="print()">Print</button>
<nav data-qikbar-ignore><a href="/terms">Terms</a></nav>
```

Choosing the item clicks the element.

## Recents, pins and aliases

Without a search, the bar shows pinned items first and then up to four that were used often or lately. What people use also ranks higher when they search. They pin an item with ⌘⇧P, or give it a short name with ⌘. and Alias.

All of it is saved in their browser. `recents: false` and `pins: false` turn it off.
