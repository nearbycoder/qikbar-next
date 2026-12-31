---
title: Extensions
description: Use one, let visitors install them, or write and publish your own.
group: Guides
order: 8
---

An extension is one file with commands, instant answers and tools for the AI. The [marketplace](/extensions) has free ones that work on any site.

> Extensions run with the same rights as any other script on your page. All of them in the marketplace are open source. Each one's page shows its code and the sites it contacts.

## Use one

With the script tag, list the ids:

```html
<script src="https://qikbar.com/q.js" data-use="weather uuid" async></script>
```

In code:

```ts
import { qikbar } from '@qikbar/qikbar'

const bar = qikbar({ use: ['uuid'] })

bar.add('weather', { unit: 'fahrenheit' })
```

`add` takes settings too, and returns a function that removes the extension.

An id loads the code from qikbar.com when the browser is idle. To keep the code in your project instead, copy it in. You can then read it, change it and update it when you like:

```sh
npx @qikbar/qikbar add weather
```

`npx @qikbar/qikbar list` shows all of them, `info weather` describes one, and `remove weather` takes it out.

## Let visitors install them

Set `store: true`, or `data-store` on the script tag. The bar then has an Extensions command where visitors choose their own. What they install is saved in their browser, and its code loads when they first use it.

A link can offer some. It asks first, and works only on sites that turned the store on:

```text
https://example.com/#qik+weather,uuid
```

The store is off by default, because it lets visitors run marketplace code on your page.

## Write one

```js
export default {
  id: 'dice',
  title: 'Dice',
  about: 'Roll dice, or type 2d6.',
  icon: 'dice',
  tags: ['Fun'],
  items: [
    {
      title: 'Roll a die',
      keywords: ['random', 'number'],
      run: () => ({ toast: `You rolled ${1 + Math.floor(Math.random() * 6)}` }),
    },
  ],
  sources: [
    {
      match: /^[1-9]d\d{1,2}$/i,
      top: true,
      search(query) {
        const [count = 1, sides = 6] = query.toLowerCase().split('d').map(Number)
        let total = 0
        for (let i = 0; i < count; i++) total += 1 + Math.floor(Math.random() * sides)
        return [{ title: `${total}`, subtitle: query, icon: 'dice', copy: `${total}` }]
      },
    },
  ],
}
```

Pass the object to `use` to try it. In TypeScript, give it the type `Extension`. Items, sources and views are the same as in your own code: see [Commands](/docs/commands), [Live search](/docs/sources) and [Views](/docs/views).

| Field | What it does |
| --- | --- |
| `id`, `title`, `about` | Lowercase words joined by dashes, a name, and one sentence |
| `icon`, `tags`, `by` | The icon, the categories, and who made it |
| `items`, `sources` | Commands and answers |
| `prefs` | Settings, as [form fields](/docs/api#field). `value` is the default |
| `tools` | [Functions for the AI](/docs/ai#tools) |
| `setup` | Runs once when the extension is added, and returns a function that cleans up |

`ctx.prefs` has the settings. One that is required and has no value is asked for the first time it's needed. `ctx.store` saves values for this extension only:

```js
export default {
  id: 'standup',
  title: 'Standup',
  about: 'Start the daily meeting and count how often you did.',
  icon: 'users',
  prefs: [{ name: 'room', label: 'Meeting link', type: 'url' }],
  items: [
    {
      title: 'Start standup',
      run({ prefs, store, go, toast }) {
        const count = Number(store.get('count') ?? 0) + 1
        store.set('count', count)
        go(prefs.room)
        toast(`Standup number ${count}`)
      },
    },
  ],
}
```

## Publish it

Extensions are published by pull request.

1. Fork and clone the [repository](https://github.com/nearbycoder/qikbar-next), and run `bun install`.
2. Start from a file that works:

```sh
bun extensions/new.ts dice "Dice" Fun
```

3. Write your extension in `extensions/src/dice.js`. It imports nothing. Next to it, export `demo`, a search that shows it off, and `tests`. Visitors never download these two:

```js
export const demo = 'roll a die'
export const tests = [
  { item: 0, shows: /You rolled [1-6]/ },
  { query: '1d6', shows: /[1-6]/ },
  { query: 'six dice', rows: 0 },
]
```

4. Check it, and open a pull request:

```sh
bun extensions/test.ts dice
```

The [extension guide](https://github.com/nearbycoder/qikbar-next/blob/main/extensions/README.md) has the test steps, patterns and what makes a good one. When the pull request is merged, the extension appears in the marketplace.
