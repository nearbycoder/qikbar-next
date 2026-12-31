---
title: Frameworks
description: React, Next.js, Vue, Nuxt, Svelte, Solid, Angular, HTMX and a web component.
group: Start
order: 2
---

`npx @qikbar/qikbar` writes the code below for your project. Every binding takes the same [options](/docs/api#config), can be imported on a server, and lets a component add items for as long as it is on the page.

Pass your router's function as `navigate`. Without it a link loads a new page, unless the same link is on the page: then the bar clicks that one, and your router handles it.

## React and Next.js

```tsx
'use client'

import { useRouter } from 'next/navigation'
import { Qikbar } from '@qikbar/qikbar/react'

export function CommandBar() {
  const router = useRouter()
  return (
    <Qikbar
      navigate={(href) => router.push(href)}
      items={[
        { title: 'Projects', href: '/projects', icon: 'folder' },
        { title: 'Billing', href: '/settings/billing', icon: 'card' },
      ]}
    />
  )
}
```

In Next.js, render `<CommandBar />` before `</body>` in `app/layout.tsx`. With another router, use its function instead: `useNavigate` in React Router, for example.

A page can add what belongs to it:

```tsx
'use client'

import { useItems } from '@qikbar/qikbar/react'

export function Project({ id, name }: { id: string; name: string }) {
  useItems([
    {
      title: `Archive ${name}`,
      icon: 'trash',
      async run() {
        const res = await fetch(`/api/projects/${id}/archive`, { method: 'POST' })
        if (!res.ok) throw new Error('The project could not be archived. Try again.')
        return { toast: `Archived ${name}` }
      },
    },
  ])
  return <h1>{name}</h1>
}
```

You don't need `useMemo` or `useCallback`: functions always see the latest props and state.

| Hook | What it does |
| --- | --- |
| `useItems(items)` | Adds items |
| `useSource(source)` | Adds a [source](/docs/sources) |
| `useExtension(extension, prefs)` | Adds an [extension](/docs/extensions), by object or id |
| `useQikbar()` | The [bar](/docs/api#bar), or undefined until it is there |
| `useIsOpen()` | Whether the bar is open |

Vue and Solid have the same ones. There, the last two return a ref and an accessor.

## Vue and Nuxt

```vue
<script setup lang="ts">
import { RouterView, useRouter } from 'vue-router'
import { Qikbar, type Item } from '@qikbar/qikbar/vue'

const router = useRouter()
const items: Item[] = [
  { title: 'Projects', href: '/projects', icon: 'folder' },
  { title: 'Billing', href: '/settings/billing', icon: 'card' },
]
</script>

<template>
  <Qikbar :items="items" :navigate="router.push" />
  <RouterView />
</template>
```

When items use reactive state, give `useItems` a function:

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { useItems } from '@qikbar/qikbar/vue'

const count = ref(0)
useItems(() => [{ title: `Add one to ${count.value}`, icon: 'plus', run: () => void count.value++ }])
</script>

<template>
  <p>{{ count }}</p>
</template>
```

In Nuxt, start the bar in a plugin such as `app/plugins/qikbar.client.ts`:

```ts
import { qikbar } from '@qikbar/qikbar/vue'

export default defineNuxtPlugin(() => {
  const router = useRouter()
  qikbar({
    navigate: (href) => void router.push(href),
    items: [{ title: 'Projects', href: '/projects', icon: 'folder' }],
  })
})
```

## Svelte and SvelteKit

In `src/routes/+layout.svelte`:

```svelte
<script lang="ts">
  import { onMount } from 'svelte'
  import { goto } from '$app/navigation'
  import { bar, start } from '@qikbar/qikbar/svelte'

  let { children } = $props()

  onMount(() => start({
    navigate: goto,
    items: [
      { title: 'Projects', href: '/projects', icon: 'folder' },
      { title: 'Billing', href: '/settings/billing', icon: 'card' },
    ],
  }).destroy)
</script>

<button onclick={() => $bar?.open()}>Search</button>
{@render children()}
```

`add` adds items, a source or an extension. In an effect, they follow the component's state and leave with it:

```svelte
<script lang="ts">
  import { add } from '@qikbar/qikbar/svelte'

  let count = $state(0)

  $effect(() => add({ title: `Add one to ${count}`, icon: 'plus', run: () => void count++ }))
</script>

<p>{count}</p>
```

`$isOpen` tells whether the bar is open. The actions `use:qikbar` and `use:items` do the same as `start` and `add`, but newer versions of Svelte warn about actions.

## Solid

```tsx
import { useNavigate } from '@solidjs/router'
import { Qikbar } from '@qikbar/qikbar/solid'

export function CommandBar() {
  const navigate = useNavigate()
  return (
    <Qikbar
      navigate={(href) => navigate(href)}
      items={[
        { title: 'Projects', href: '/projects', icon: 'folder' },
        { title: 'Billing', href: '/settings/billing', icon: 'card' },
      ]}
    />
  )
}
```

When items use signals, give `useItems` a function:

```tsx
import { createSignal } from 'solid-js'
import { useItems } from '@qikbar/qikbar/solid'

export function Counter() {
  const [count, setCount] = createSignal(0)
  useItems(() => [{ title: `Add one to ${count()}`, icon: 'plus', run: () => void setCount(count() + 1) }])
  return <p>{count()}</p>
}
```

## Angular

```ts
import { Component, DestroyRef, inject } from '@angular/core'
import { Router, RouterOutlet } from '@angular/router'
import { qikbar } from '@qikbar/qikbar'

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `<button data-qikbar-open>Search</button><router-outlet />`,
})
export class App {
  constructor() {
    const router = inject(Router)
    const bar = qikbar({
      navigate: (href) => void router.navigateByUrl(href),
      items: [{ title: 'Projects', href: '/projects', icon: 'folder' }],
    })
    inject(DestroyRef).onDestroy(() => bar.destroy())
  }
}
```

## Web component

For HTMX, Rails, Laravel and other pages made on a server. Links and buttons inside `<qik-bar>` become items and are not shown:

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/@qikbar/qikbar@1.0.0/dist/element.js"></script>

<qik-bar placeholder="Search Acme" launcher="touch" use="weather uuid">
  <a href="/orders" data-icon="cart" data-section="Pages">Orders</a>
  <a href="/customers" data-icon="users" data-section="Pages" data-keywords="people,accounts">Customers</a>
  <button onclick="print()" data-icon="printer" data-shortcut="mod+shift+u">Print this page</button>
</qik-bar>
```

With a bundler, use `import '@qikbar/qikbar/element'` instead of the first line.

- [Options](/docs/api#config) that are text or on and off are attributes. All of them are also properties, such as `element.navigate`.
- `inline` shows the bar where the element is. `name` separates the saved data of several bars.
- An item can have `data-icon`, `data-section`, `data-subtitle`, `data-hint`, `data-shortcut` and `data-keywords`, with commas between the words.
- `element.bar` is the [bar](/docs/api#bar). Its events arrive as `qik-open`, `qik-run` and so on, with the details in `event.detail`.
- The list follows the elements inside, so a server can add and remove them.

With HTMX, put `hx-` attributes on those elements. Choosing one clicks it:

```html
<qik-bar>
  <a href="/orders" hx-boost="true" data-icon="cart">Orders</a>
  <button hx-post="/orders/sync" hx-swap="none" data-icon="refresh">Sync orders</button>
</qik-bar>
```
