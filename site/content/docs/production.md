---
title: Going live
description: Security policy, browsers, speed, hosting, saved data, analytics and tests.
group: Reference
order: 21
---

## Content-Security-Policy

| What you use | What the policy needs |
| --- | --- |
| The npm package | `script-src 'self'` |
| The script tag | `script-src https://qikbar.com`, or a nonce on the tag |
| Fastest search | `script-src 'wasm-unsafe-eval'`. Without it, a slower search in JavaScript takes over by itself |
| Extensions by id | `script-src https://qikbar.com` |
| The store | `script-src https://qikbar.com` and `connect-src https://qikbar.com` |
| What an extension contacts | Its sites in `connect-src`. Its [page](/extensions) lists them |
| AI | Your server's address in `connect-src`. With `byok()`, the services' addresses |

For a script tag with some extensions and the store:

```text
script-src 'self' https://qikbar.com 'wasm-unsafe-eval'; connect-src 'self' https://qikbar.com
```

The bar needs nothing in `style-src`, and no `unsafe-inline`.

## Browsers

Chrome and Edge 123, Safari 17.5, Firefox 128, and anything newer. The CSS that the bar uses decides this. On a server, every import is safe and does nothing.

## Speed

A page loads only a small script that listens for the shortcut. The rest comes later:

| What | When it loads |
| --- | --- |
| The bar with its search | When the browser is idle, or on first use |
| What runs commands and shows actions | When the bar first opens |
| Forms, Markdown, chat, the store, themes, translations | When they are first shown |

The [home page](/) has the current sizes and search times. They come from the build and from a benchmark.

`bar.preload()` loads the bar at once, for example when you know that someone is about to use it.

## Host the files yourself

Copy these from the npm package to the folder your server serves, here `public`:

```sh
npm install @qikbar/qikbar
cp node_modules/@qikbar/qikbar/dist/q.js public/
cp -r node_modules/@qikbar/qikbar/dist/q node_modules/@qikbar/qikbar/dist/x public/
```

```html
<script src="/q.js" async></script>
```

`q` has the parts that load later and `x` the extensions, both found next to `q.js`. Nothing is loaded from qikbar.com then.

A CDN can also serve one fixed version:

```html
<script src="https://cdn.jsdelivr.net/npm/@qikbar/qikbar@1.0.0/dist/q.js" async></script>
```

With the npm package, extensions by id come from qikbar.com unless you set `registry` to the full address of your own copy of `x`.

`https://qikbar.com/q.js` always is the latest version, so don't add an `integrity` attribute to it.

## Saved data

The bar sets no cookies and sends us no data. It keeps this in `localStorage`, each under a name that starts with `qik:`:

- recently used items, pins and aliases
- extensions that the visitor installed, with their settings and data
- vectors for [search by meaning](/docs/ai#search-by-meaning)
- the visitor's own AI key, with `byok()`

`id` changes the start of the names, except for the key. `storage: null` saves nothing. `storage` also takes an object with `getItem`, `setItem` and `removeItem`.

## Analytics

`on` gets every event:

```ts
import { qikbar } from '@qikbar/qikbar'

const track = (name: string, data: object) => navigator.sendBeacon('/api/events', JSON.stringify({ name, ...data }))

qikbar({
  on(event) {
    if (event.type == 'run') track('command', { id: event.id, via: event.via })
    if (event.type == 'search' && !event.results) track('nothing found', { query: event.query })
  },
})
```

| Event | When | Details |
| --- | --- | --- |
| `open`, `close` | The bar opens or closes | |
| `search` | Typing pauses | `query`, `results` |
| `run` | An item or action runs | `id`, `title`, `via` |
| `ask` | Someone asks the AI | `prompt` |
| `install`, `uninstall` | A visitor changes their extensions | `id` |
| `error` | A command or the AI fails | `message` |

Searches without results show what people expect to find. What they type can be personal, so think before you store `query` and `prompt`.

Give items an `id` if you count them. Otherwise it is made from the section and title, and changes with them.

## Tests

The bar is in an open shadow root, which Playwright looks into by itself:

```ts
import { expect, test } from '@playwright/test'

test('the bar opens billing', async ({ page }) => {
  await page.goto('/')
  await page.keyboard.press('ControlOrMeta+k')
  await page.getByRole('combobox').fill('billing')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/settings/billing')
})
```

Look for roles and text, not for class names.
