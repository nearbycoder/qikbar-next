<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-wordmark-dark.svg">
    <img src="assets/logo-wordmark-light.svg" width="280" alt="Qikbar">
  </picture>
</p>

<p align="center"><strong>Cmd+K for any website.</strong></p>

<p align="center">
  <a href="https://qikbar.com">Website</a> ·
  <a href="https://qikbar.com/docs">Docs</a> ·
  <a href="https://qikbar.com/extensions">Extensions</a> ·
  <a href="https://qikbar.com/themes">Themes</a> ·
  <a href="https://qikbar.com/llms.txt">llms.txt</a>
</p>

One line gives any page a bar made from its own links:

```html
<script src="https://qikbar.com/q.js" async></script>
```

In a project, this finds your framework, installs the package and shows you what it changed:

```sh
npx @qikbar/qikbar
```

Or do it by hand:

```ts
import { qikbar } from '@qikbar/qikbar'

qikbar({
  items: [
    { title: 'Billing', href: '/settings/billing', icon: 'card' },
    {
      title: 'New project',
      icon: 'plus',
      shortcut: 'c p',
      run: () => ({ title: 'New project', form: [{ name: 'name' }], submit: ({ name }) => ({ toast: `Created ${name}` }) }),
    },
  ],
  sources: [{
    title: 'Customers',
    search: (query, { signal }) => fetch(`/api/customers?q=${encodeURIComponent(query)}`, { signal }).then((r) => r.json()),
  }],
})
```

## What it does

- **Small.** A page loads less than 1.8 KB. The interface, with search, follows when the browser is idle and is under 14.2 KB. No dependencies. Tests fail when either grows.
- **Fast.** Search is WebAssembly, written in [Blood](https://github.com/anomalyco/blood), with a JavaScript matcher where that is blocked. Only visible rows are drawn. [Measurements](engine/bench.json).
- **Commands.** Links, code, arguments, actions, shortcuts, confirmations, undo, pins and aliases.
- **Views.** Lists, grids, side panes, Markdown, forms and chat.
- **Extensions.** One small file each, added by name in the script tag, in code, or by visitors when you allow it.
- **AI with your own model.** Claude, OpenAI, Gemini, any compatible server or the model in Chrome. It can run your commands. MCP and WebMCP are supported.
- **Everywhere.** React, Vue, Svelte, Solid, a web component or plain JavaScript. Ten languages, light and dark, keyboard, screen reader and touch.

Version 1.0 is a rewrite and is not compatible with 0.x.

## The repository

| Folder | |
| --- | --- |
| `packages/qikbar` | The npm package |
| `engine` | The search engine, in Blood |
| `extensions` | The marketplace, one file per extension |
| `site` | qikbar.com and its server, in Blood |
| `examples` | A plain page and a React app |

[ARCHITECTURE.md](ARCHITECTURE.md) explains how it fits together, and [CONTRIBUTING.md](CONTRIBUTING.md) how to change it.

## Deployment

Coolify builds the Dockerfile from `main` when it receives the signed GitHub push webhook. It then runs `bun /site-health.mjs` in the new container, so the image needs Bun and a shell; if that fails, the old version stays. Verify `/healthz` and `/q.js` on qikbar.com after deployment.

## License

[MIT](LICENSE)
