---
title: Live search
description: Results from your own data while someone types.
group: Guides
order: 6
---

A source is a function that turns what was typed into items:

```ts
import { qikbar } from '@qikbar/qikbar'

interface Customer { id: number; name: string; email: string }

qikbar({
  sources: [
    {
      title: 'Customers',
      min: 2,
      async search(query, { signal }) {
        const res = await fetch(`/api/customers?q=${encodeURIComponent(query)}`, { signal })
        if (!res.ok) throw new Error('Customers can’t be searched right now.')
        const customers: Customer[] = await res.json()
        return customers.map((c) => ({
          id: `customer-${c.id}`,
          title: c.name,
          subtitle: c.email,
          icon: 'user',
          href: `/customers/${c.id}`,
        }))
      },
    },
  ],
})
```

- Pass on `signal`. It cancels requests that are no longer needed. Late answers to old searches are never shown.
- Your server does the searching. The bar shows the items in the order you return them.
- When nothing is found and the source threw an error, the visitor sees its message.

| Field | What it does |
| --- | --- |
| `title` | The heading above the results |
| `match` | Asks only when the search fits this regular expression |
| `min` | Shortest search. Default 1 |
| `wait` | Pause in typing before asking, in ms. Default 150, or 0 with `match` |
| `limit` | Most results. Default 8 |
| `top` | Shows the results above everything else |

`bar.add(source)` adds one later. In React, Vue and Solid, `useSource` adds one for as long as a component is on the page.

## Instant answers

With `match` and `top`, a source answers one kind of question and stays out of the way otherwise:

```ts
import type { Source } from '@qikbar/qikbar'

export const orders: Source = {
  match: /^#\d+$/,
  top: true,
  search: (query) => [{ title: `Open order ${query}`, icon: 'cart', href: `/orders/${query.slice(1)}` }],
}
```

## A search of its own

When results would crowd the main list, open them in a [view](/docs/views#list) instead: an item such as "Search customers" whose list is a function.

## Many items

The bar searches thousands of items without a pause, and draws only the rows on screen. If you can send all records to the browser, put them in `items` with `quiet: true` and skip the server.

To find items by meaning, see [semantic search](/docs/ai#search-by-meaning).
