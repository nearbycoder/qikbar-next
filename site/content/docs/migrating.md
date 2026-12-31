---
title: Moving from 0.x
description: What changed in version 1.0, and the new name for everything.
group: Reference
order: 31
---

Version 1.0 is a rewrite. It is smaller and faster, and most names are shorter. Code for 0.x doesn't run on it, but the ideas are the same, and TypeScript points at what is left to rename.

> Pages that load `qikbar.global.js` from a CDN without a version number stop working when 1.0 is released, because that file is gone. Pin the old version, `@qikbar/qikbar@0.2.2`, or change to `q.js`.

## In four steps

1. Update the package: `npm install @qikbar/qikbar@latest`. With the old script tag, use `<script src="https://qikbar.com/q.js" async></script>`.
2. Rename `createQikbar` to `qikbar`, and move `routes` and `commands` into `items`.
3. Go through the tables below.
4. Run your type checker.

Pins, aliases and recents are saved under new names, so visitors start without them.

## Setup

| 0.x | 1.0 |
| --- | --- |
| `createQikbar(config)` | `qikbar(config)` |
| `Qikbar.createQikbar` from the script tag | `window.qikbar`, ready when the `qikbar` event fires |
| `<QikbarProvider>`, `<QikbarTrigger>` | `<Qikbar>`, and `data-qikbar-open` on any button |
| `useCommands` | `useItems` |
| `<qik-command>` | A link or button inside `<qik-bar>` |
| `qikbarStore` | `start`, `add` and `bar` from `@qikbar/qikbar/svelte` |

## Options

| 0.x | 1.0 |
| --- | --- |
| `commands`, `routes` | `items`. A route's `path` is `href` |
| `extensions` | `use` |
| `autoIndex` | `index` |
| `appearance` | `mode` |
| `namespace` | `id` |
| `personalize` | `pins` |
| `onOpen`, `onClose`, `onRun`, `onEvent` | `on`, which gets every event |
| `recents: 4` | `recents`, true or false |
| `classNames`, `unstyled` | [Themes](/docs/theming) and `css` |
| `nonce` | Not needed |
| `fallbacks` | A [source](/docs/sources) without `match` |
| `container`, `dir`, `footer`, `branding`, `touch`, `actionsHotkey` | Gone. The bar finds these out by itself |

## Items and actions

| 0.x | 1.0 |
| --- | --- |
| `url` | `href`. Other sites open in a new tab |
| `view: list(…)` | `run: () => ({ list: … })` |
| `arguments`, `ctx.arguments` | `args`, `ctx.args`. They are required unless `optional` |
| `accessories` | `hint`, one text |
| `description` | `keywords`, or `detail` |
| `searchOnly` | `quiet` |
| `priority` | `boost` |
| `style: 'destructive'` | `danger: true` |
| `keepOpen` | Return `false` |
| `runMany` | `many` |
| `action.copy(text)`, `action.open(url)` | `run: () => ({ copy: text })`, and `href` on an item |

## Context and bar

| 0.x | 1.0 |
| --- | --- |
| `ctx.navigate`, `ctx.openUrl` | `ctx.go` |
| `ctx.storage` | `ctx.store` |
| `ctx.preferences` | `ctx.prefs` |
| `ctx.selection` | `ctx.marked`. The new `ctx.selection` is text selected on the page |
| `ctx.ai.ask(prompt)` | `ctx.ask(prompt)` |
| `toast({ style: 'success', duration })` | `toast({ kind: 'ok', time })` |
| `confirm({ confirmLabel, destructive })` | `confirm({ yes, danger })` |
| `bar.register`, `bar.addSource`, `bar.use` | `bar.add` |
| `bar.configure` | `bar.set` |
| `bar.commands()` | `bar.items()` |
| `bar.on('run', handler)` | `bar.on(handler)` |

## Views, sources and extensions

| 0.x | 1.0 |
| --- | --- |
| `list({ items })`, `grid({ items })` | `{ list: items }`, `{ grid: items }` |
| `items: ({ query, signal }) => …` | `list: (query, { signal }) => …` |
| `detail({ markdown, metadata })` | `{ detail: markdown, meta }` |
| `form({ fields, onSubmit, submitLabel })` | `{ form: fields, submit, button }` |
| `required`, `defaultValue`, `validate` | `optional`, `value`, `check`. Fields are required by default |
| `chat({ prompt })` | `{ chat: prompt }` |
| `detail: true`, `multiSelect`, `emptyView`, `debounce` | `split`, `multi`, `empty`, `wait` |
| `search({ query, signal })` | `search(query, { signal })` |
| `minQueryLength`, `position: 'top'` | `min`, `top` |
| `defineExtension({ name, description, commands })` | `{ id, about, items }`, without a function |
| `preferences`, `author` | `prefs`, `by` |
| `calculator()` | Built in |
| `themeSwitcher()`, `page()`, `shortcuts()` | [Extensions](/extensions) from the marketplace |

## AI

| 0.x | 1.0 |
| --- | --- |
| `proxy('/api/qikbar')` | `ai: '/api/qikbar'` |
| `anthropic({ apiKey })` | `claude({ key })` |
| `openaiCompatible`, `ollama` | `openai({ url, model })` |
| `browserAI()` | `chrome()` |
| `createHandler`, `createEmbeddingsHandler` | `handler` |
| `toNodeHandler` | `toNode` |
| `parameters`, `description` of a tool | `input`, `about` |
| `webmcp: { … }` | `webmcp`, true or false |

## Themes

| 0.x | 1.0 |
| --- | --- |
| `theme: { preset: 'nord', vars: { … } }` | `theme: 'nord'`, or `theme: { accent, bg, … }` |
| `linear`, `raycast`, `vercel`, `midnight`, `light`, `dark` | `ink` comes closest. `mode` sets light or dark |
| `--qb-accent` and the other `--qb-` properties | `--qik-accent` and [seven more](/docs/theming#make-your-own) |
