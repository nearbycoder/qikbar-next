# Qikbar

Cmd+K for any website: a small, fast command bar with search, commands, extensions and AI.

```sh
npx @qikbar/qikbar
```

This finds your framework, installs the package and shows you what it changed. Or do it by hand:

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
})
```

| Import | |
| --- | --- |
| `@qikbar/qikbar` | `qikbar()` and the types |
| `@qikbar/qikbar/react`, `/vue`, `/svelte`, `/solid` | Components and hooks |
| `@qikbar/qikbar/element` | The `<qik-bar>` element |
| `@qikbar/qikbar/ai` | Model providers, MCP and embeddings |
| `@qikbar/qikbar/server` | The AI endpoint for your server |
| `@qikbar/qikbar/themes` | The built-in themes as objects |

Without a build step: `<script src="https://qikbar.com/q.js" async></script>`

[Docs](https://qikbar.com/docs) · [Extensions](https://qikbar.com/extensions) · [GitHub](https://github.com/nearbycoder/qikbar-next) · MIT

Version 1.0 is a rewrite and is not compatible with 0.x.
