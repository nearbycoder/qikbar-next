---
title: Quick start
description: Put a command bar on your site in a minute.
group: Start
order: 1
---

## With a script tag

Add this line to your pages:

```html
<script src="https://qikbar.com/q.js" async></script>
```

Reload and press ⌘K, or Ctrl+K on Windows and Linux. The bar lists the links in your page's `nav`, `header` and `aside`, finds headings that have an `id`, and works out sums and units such as `15% of 240` and `5 km in miles`.

Attributes on the tag set its options:

| Attribute | What it does |
| --- | --- |
| `data-use="weather uuid"` | Adds [extensions](/extensions) by id |
| `data-theme="auto"` | Takes the font, colors and corners of [your site](/docs/theming) |
| `data-theme="nord"` | Uses a built-in [theme](/themes) |
| `data-shader="blood"` | Uses a [shader](/docs/theming#shaders) in place of a theme: `blood`, `chrome` or `glass`. The colors come from your CSS |
| `data-accent="#0a7f5a"` | Colors the selected row, also on top of a theme |
| `data-mode="dark"` | Fixes the appearance. By default the bar follows the page |
| `data-hotkey="mod+j"` | Changes the shortcut. `mod` is ⌘ on Apple devices and Ctrl elsewhere. `"false"` turns it off |
| `data-placeholder="Search Acme"` | Changes the text in the empty search box |
| `data-index="main a"` | Reads links from another part of the page. `"false"` turns this off |
| `data-lang="de"` | Fixes the [language](/docs/theming#languages). By default the page's `lang` decides |
| `data-launcher` | Shows a floating button. `"touch"` shows it on touch screens only |
| `data-store` | Lets visitors [install extensions](/docs/extensions#let-visitors-install-them) |
| `data-ai="/api/qikbar"` | Turns on [AI answers](/docs/ai) from your server |
| `data-registry="https://example.com/x"` | Loads extensions from [your own server](/docs/production#host-the-files-yourself) |

Everything else is set in code. A `qikbar` event on `window` brings the bar when it is ready:

```html
<script>
  addEventListener('qikbar', ({ detail: bar }) => {
    bar.set({
      items: [
        { title: 'Contact us', href: '/contact', icon: 'mail', keywords: ['support', 'help'] },
        { title: 'Copy phone number', icon: 'phone', copy: '+1 555 0100' },
      ],
    })
  })
</script>
<script src="https://qikbar.com/q.js" async></script>
```

## In a project

Run this in your project's folder:

```sh
npx @qikbar/qikbar
```

It finds your framework, lists what it will change and asks before it makes them. It installs the package, writes a file with your pages as items and loads it from your layout. `npx @qikbar/qikbar remove` takes all of it out again.

| Option | What it does |
| --- | --- |
| `--dry-run` | Shows the changes in full and stops |
| `--yes` | Doesn't ask. Scripts and coding agents need it |
| `--ai` | Adds the server route for [AI](/docs/ai) too |
| `--script` | Uses the script tag instead of the package |

Without Node, `curl -fsSL https://qikbar.com/setup | sh` adds the script tag to plain HTML pages.

Working with a coding agent? Give it the [setup prompt](/prompt.txt).

## By hand

```sh
npm install @qikbar/qikbar
```

Call `qikbar` once, in code that runs in the browser:

```ts
import { qikbar } from '@qikbar/qikbar'

export const bar = qikbar({
  items: [
    { title: 'Projects', href: '/projects', icon: 'folder' },
    { title: 'Billing', href: '/settings/billing', icon: 'card', keywords: ['invoice', 'plan'] },
    {
      title: 'Switch between light and dark',
      icon: 'moon',
      shortcut: 'mod+shift+l',
      run: () => void document.documentElement.classList.toggle('dark'),
    },
  ],
})
```

React, Vue, Svelte and Solid have [their own components](/docs/frameworks).

## Add a button

Phones have no ⌘K, so give people something to tap. Any element with `data-qikbar-open` opens the bar. A value becomes the search text:

```html
<button data-qikbar-open>Search</button>
<button data-qikbar-open="billing">Find billing pages</button>
```

## Next

- [Commands](/docs/commands): run code, ask for values, undo
- [Live search](/docs/sources): results from your own data
- [Views](/docs/views): lists, forms and pages inside the bar
- [Going live](/docs/production): security policy, browsers and analytics
