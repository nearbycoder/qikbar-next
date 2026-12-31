---
title: Views
description: Lists, grids, pages, forms and chats inside the bar.
group: Guides
order: 7
---

When `run` returns a view, it opens inside the bar. Esc goes back.

## List

```ts
import type { Item } from '@qikbar/qikbar'

export const members: Item = {
  title: 'Members',
  icon: 'users',
  run: () => ({
    title: 'Members',
    placeholder: 'Find a member',
    empty: 'Nobody has this name',
    async list(query, { signal }) {
      const res = await fetch(`/api/members?q=${encodeURIComponent(query)}`, { signal })
      const found: { id: number; name: string; email: string }[] = await res.json()
      return found.map((m) => ({ title: m.name, subtitle: m.email, icon: 'user', href: `/members/${m.id}` }))
    },
  }),
}
```

`list` is an array or a function. The bar searches an array itself. A function runs again whenever the text changes and does its own searching; with `filter: true` the bar searches what it returned. An async generator can show rows as they arrive.

| Field | What it does |
| --- | --- |
| `title`, `placeholder` | The heading, and the text in the empty search box |
| `empty` | The message when there are no rows |
| `query` | The search text to start with |
| `wait` | Pause in typing before the function runs, in ms. Default 120 |
| `actions` | Actions for every row |
| `split` | Shows the `detail` of the selected item, in Markdown, beside the list |
| `multi` | Lets people mark several rows |

## Mark several rows

With `multi`, people mark rows with ⇧↓ or ⌘-click. Actions that have `many` then run for all of them:

```ts
import type { Item } from '@qikbar/qikbar'

const files = ['Invoice.pdf', 'Logo.svg', 'Notes.txt']

export const cleanUp: Item = {
  title: 'Clean up files',
  icon: 'folder',
  run: () => ({
    title: 'Files',
    multi: true,
    list: files.map((name) => ({ title: name, icon: 'file' })),
    actions: [
      {
        title: 'Delete',
        icon: 'trash',
        danger: true,
        run: (_, file) => ({ toast: `Deleted ${file.title}` }),
        many: (marked) => ({ toast: `Deleted ${marked.length} files` }),
      },
    ],
  }),
}
```

## Grid

`grid` takes the same as `list`. Each cell shows the item's `image` or `icon`:

```ts
import type { Item } from '@qikbar/qikbar'

export const stickers: Item = {
  title: 'Copy a sticker',
  icon: 'smile',
  run: () => ({
    title: 'Stickers',
    columns: 6,
    grid: [
      { title: 'Party', icon: '🎉', copy: '🎉' },
      { title: 'Rocket', icon: '🚀', copy: '🚀' },
      { title: 'Idea', icon: '💡', copy: '💡' },
    ],
  }),
}
```

## Page

`detail` is Markdown, a function that loads it, or an async iterable that streams it:

```ts
import type { Item } from '@qikbar/qikbar'

export const release: Item = {
  title: 'What’s new',
  icon: 'gift',
  run: () => ({
    title: 'Release 2.4',
    detail: '## Faster exports\n\nLarge reports now take seconds.\n\n- CSV and Excel\n- [Read more](/changelog)',
    meta: [
      { label: 'Date', value: '4 March' },
      { label: 'Author', value: 'Ada', href: '/members/1' },
    ],
  }),
}
```

`meta` shows facts beside the text. ↵ copies the Markdown, or `copy` if you set it.

## Form

```ts
import type { Item } from '@qikbar/qikbar'

export const newProject: Item = {
  title: 'New project',
  icon: 'plus',
  run: () => ({
    title: 'New project',
    button: 'Create',
    form: [
      { name: 'name', label: 'Name' },
      { name: 'plan', label: 'Plan', type: 'select', options: ['Free', 'Team'] },
      {
        name: 'site',
        label: 'Website',
        type: 'url',
        optional: true,
        help: 'Shown on the project page',
        check: (value: string) => (!value || value.startsWith('https:') ? undefined : 'Start with https://'),
      },
    ],
    async submit(values) {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(values),
      })
      if (!res.ok) throw new Error('The project could not be created. Try again.')
      return { toast: `Created ${values.name}` }
    },
  }),
}
```

The types are `text`, `textarea`, `password`, `number`, `email`, `url`, `date`, `checkbox` and `select`. Fields are required unless they are `optional`. `submit` returns the same as `run`. When it throws, the message is shown and nothing that was typed is lost.

A checkbox gives true or false, an empty number is undefined, and everything else is text.

## Chat

`{ chat: true }` opens a chat with your [AI](/docs/ai), and `{ chat: 'Summarize this page' }` sends a first message. `system` adds instructions for this chat only.

## Open and change views

From outside, `bar.open({ view })` opens one. Inside `run` and in actions, `push` opens another view on top and `render` replaces the current one, which keeps the search text. Return `false` afterwards:

```ts
import type { Item, ListView } from '@qikbar/qikbar'

const done = new Set<string>()

const todo = (): ListView => ({
  title: 'To do',
  list: ['Write', 'Review', 'Ship'].map((title) => ({
    title,
    icon: done.has(title) ? 'check' : 'more',
    run({ render }) {
      done.has(title) ? done.delete(title) : done.add(title)
      render(todo())
      return false
    },
  })),
})

export const openTodo: Item = { title: 'To do', icon: 'list', run: todo }
```
