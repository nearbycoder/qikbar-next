# Architecture

Qikbar 1.0 is a ground-up rewrite. Two goals decide every trade-off: **smallest** and **fastest**. It does not keep compatibility with 0.x.

| Directory | What | Language |
| --- | --- | --- |
| `engine/` | Search and ranking, compiled to import-free WebAssembly | [Blood](https://github.com/anomalyco/blood) |
| `packages/qikbar/` | The npm package `@qikbar/qikbar`: boot, interface, AI, bindings, CLI, setup script | TypeScript |
| `extensions/` | The marketplace: one-file extensions, the registry builder and their tests | JavaScript |
| `site/` | qikbar.com: static pages built with [blood-web](https://github.com/anomalyco/blood-web), and the server | Blood |
| `examples/` | Small apps that use the package | |

## Rules

1. **Nothing loads before it is needed.** A page pays for the boot script only. The interface loads when the browser is idle or on first use. Running a command, lists, forms, chat, Markdown, the store, themes and translations are separate chunks.
2. **Blood where it wins.** Hot or parse-heavy pure functions are Blood. DOM work is TypeScript, because every DOM call from WebAssembly goes through JavaScript anyway.
3. **It must work when WebAssembly can't.** Strict CSPs block it. `engine.ts` then loads a small JavaScript matcher behind the same interface.
4. **No size or speed claim without a measurement.** The build writes `packages/qikbar/dist/sizes.json`; the website reads its numbers from it, and tests compare them with the budgets.
5. **No runtime dependencies.**

## Budgets

Brotli 11, 1 KB = 1,000 bytes, checked by `test/size.test.ts` (extensions: by their build).

| | Budget | Now | 0.2.2 |
| --- | ---: | ---: | ---: |
| Boot (`q.js`, or `import { qikbar }` after minifying) | 1.8 KB | 1.78 KB | 3.01 KB |
| Interface, loaded when idle: search, rows, styles and common icons | 14.2 KB | 14.10 KB | 38.45 KB |
| The same with `ui-act.ts`, needed when the bar first opens | 18.7 KB | 18.65 KB | |
| Search engine, inside the interface | 4 KB | 3.90 KB | |
| Each other chunk (form, Markdown, chat, store…) | 4.1 KB | up to 4.05 KB | |
| Median of the 500 extensions | 0.9 KB | 0.86 KB | |

A chunk is counted without the modules listed on their own: a first chat also loads `md` and `ask`.
In 0.2.2 the interface, search and extensions were one file.

## The package (`packages/qikbar/src`)

`types.ts` is the public contract.

| File | Loaded | What |
| --- | --- | --- |
| `index.ts`, `boot.ts`, `hotkeys.ts` | boot | `qikbar(config)`: hotkeys, item shortcuts, `[data-qikbar-open]` clicks, `#qik+id` links. Queues calls, and what the user types, until `ui.ts` arrives |
| `global.ts` | boot | The `q.js` script-tag build. Reads `data-*` attributes, sets `window.qikbar`, fires a `qikbar` event on `window` |
| `ui.ts`, `ui-rows.ts`, `ui-keys.ts`, `styles.ts`, `icons.ts` | idle | Shadow root, native `<dialog>`, keyed and virtualized rows, search, recents, sources |
| `engine.ts` | idle | Wraps the WebAssembly engine, embedded as base64 |
| `ui-act.ts` | first open or run | Running items, the actions panel, arguments, toasts, announcements, confirm, pins, aliases |
| `ui-ext.ts` | first use of any of these | Lists and grids, extensions and their manifests, items from the page's links, settings, the launcher |
| `md.ts`, `form.ts`, `chat.ts`, `ask.ts`, `agent.ts`, `store.ts`, `themes.ts`, `icons-more.ts`, `calc.ts` | on use | `agent.ts` offers the bar to a model; chat and WebMCP share it |
| `shader.ts`, `shaders.ts` | when a theme has a shader | One WebGL 2 canvas behind the text. The build minifies templates marked `/* glsl */` |
| `webmcp.ts`, `semantic.ts`, `engine-js.ts` | when configured, or when WebAssembly is blocked | |
| `labels/en/*.ts` | with the chunk that shows them | English. Other languages are one file each, `labels/<code>.ts` |
| `ai/`, `server/` | separate entries | Providers, MCP client, server handler |
| `react.ts`, `vue.ts`, `svelte.ts`, `solid.ts`, `element.ts` | separate entries | Thin bindings over `bind.ts` |

`internal.ts` is what chunks may use of the interface. Names that end in `_` are shortened by the build, so they work only between files of one build.

### Files that `q.js` loads

`q.js` loads `q/<hash>/ui.js`, and the other chunks are beside it. The folder is named after its content, so it is cached forever; the files in it have plain names, because 25 hashes would cost the interface 100 bytes. `q.js` itself is cached for five minutes. A page that was open during a release still asks for the chunks of its own release, so the site's build copies those of the last five from the live site; `releases.json` lists them. A `q.js` from before that, which asks for its old `ui.js`, is sent to the current one. That works because the two talk only through public names.

### Engine interface (`engine.ts`)

```ts
interface Hit { i: number; score: number; at: number[] }   // index, score, UTF-16 offsets in the title
interface Engine {
  load(items: Item[]): void
  search(query: string, limit: number, boost?: Float32Array): Hit[]
}
export function engine(): Engine          // synchronous
export const ready: Promise<boolean>      // true when WebAssembly is in use
```

An empty query returns the items as they are. In the moment before WebAssembly is ready, a query finds the titles that contain it.

The host owns all memory: it writes packed text and offsets after the module's own data and passes slices in, so the engine needs no allocator. A query touches only WebAssembly memory. The compiled engine is committed in `src/generated/engine.ts` with a hash of its source, which CI checks. Compilers write different bytes for the same source, so the bytes can't be compared.

### Interface

- **Shadow DOM and `adoptedStyleSheets`.** The page's CSS can't break the bar, the bar's can't leak, and no `style-src` exception or nonce is needed.
- **Native `<dialog>`** for the top layer, focus trap and inert background. No z-index.
- **ARIA** combobox and listbox with `aria-activedescendant`. Reduced motion, forced colors and touch are supported.
- **Custom properties** `--qik-accent`, `--qik-on-accent`, `--qik-bg`, `--qik-fg`, `--qik-font`, `--qik-radius`, `--qik-width`. Everything else is derived with `color-mix()`.
- **Contrast.** All text has at least 4.5:1 on what is behind it, in every built-in theme; `auto` is as readable as the page it copies. Muted text is 72% of the text colour; on the selected row there is no muted text.
- **Page swaps.** When Turbo, htmx or a script replaces `<body>`, the bar closes and moves into the new one. An inline bar stays where it was put.
- **Errors while the bar is closed** go to `on` and the console. A visitor sees them only after running something.

### Browsers

Chrome and Edge 123, Safari 17.5 and Firefox 128, or newer. From [MDN's compatibility data](https://github.com/mdn/browser-compat-data):

| Needed for | Chrome | Safari | Firefox |
| --- | ---: | ---: | ---: |
| `light-dark()` | 123 | 17.5 | 120 |
| `oklch(from …)`: text on an accent without `onAccent` | 122 | 16.4 | 128 |
| CSS nesting | 120 | 17.2 | 117 |
| `popover`: toasts | 114 | 17 | 125 |
| `DecompressionStream`: the engine | 103 | 16.4 | 113 |

Safari before 18 follows an older draft of `oklch(from …)` that differs only in arithmetic on `h`, which is not used here. Safari has no `requestIdleCallback`: there the interface loads right after the page instead of when the browser is idle. `user-select` needs its `-webkit-` prefix before Safari 27.3.

## Extensions

One file per extension, `extensions/src/<id>.js`:

```js
export default {
  id: 'uuid',
  title: 'UUID Generator',
  about: 'Make random UUIDs.',
  icon: 'key',
  tags: ['Developer'],
  items: [{ title: 'Generate UUID', icon: 'key', run: () => ({ copy: crypto.randomUUID() }) }],
}

export const demo = 'uuid'                                    // a query that shows it off
export const tests = [{ item: 0, copies: /^[0-9a-f-]{36}$/ }] // run by `bun run test:ext`
```

`demo` and `tests` never ship. An extension imports nothing, so each file works alone.

### Registry

`bun extensions/build.ts` writes, for the website and the npm package:

- `x/<id>.js`: the minified ES module, whose default export is the `Extension`
- `x/index.json`: `{ "v": 1, "extensions": Manifest[] }`, sorted by title
- `x/src/<id>.js`: the readable source without `demo` and `tests`, for `qikbar add` (website only)

A manifest has everything the bar shows before an extension's code is needed, so an installed extension costs no download until one of its commands runs or its `match` pattern fits the query.

### Ways to install

1. **In the bar.** With `store: true`, "Extensions" lists the marketplace; ↵ installs. The manifest is saved in `localStorage`.
2. **From a link.** `https://your-site.example/#qik+weather,uuid` asks the user, then installs. It works only where the site enabled `store`, and only for ids in the registry.
3. **In a script tag.** `data-use="weather uuid"`.
4. **In code.** `use: ['weather']`, or `npx @qikbar/qikbar add weather` to copy the source into your project.

Extensions run with the page's privileges, like any script. That is why the store is off by default, links always ask, and ↵ in that question means no.

## Setup

- `<script src="https://qikbar.com/q.js" async></script>` gives any page a working bar made from its own links.
- `npx @qikbar/qikbar` (or `curl -fsSL https://qikbar.com/setup | sh`) detects the framework, installs the package or adds the script tag, and prints what it changed. It is idempotent, has `--dry-run`, and `remove` undoes it.

## Design

Two inks on paper, or on black: the look of [Blood](https://blood-lang.org), the language the search engine, the website and its server are written in. The one gesture is the one a command bar owns: the selected row is a solid slab of red ink, and the letters on it show the ground.

| Token | Light | Dark |
| --- | --- | --- |
| Red (selected row, stamps, focus) | `#C8142F` | `#EA2C45` |
| On red | `#FFFFFF`; the paper on the website | `#0A0A0A` |
| Red text and links | `#C0122B` | `#FF4258` |
| Ink (text) | `#0F0D0D` | `#F2F2F2` |
| Surface of the bar | `#FFFFFF` | `#161413` |
| Page | `#F2F1EF` | `#0A0A0A` |
| Panels on the page | `#E7E5E2` | `#161413` |

- Red text and red slabs are different reds, because each must reach a contrast of 4.5 on its ground.
- A slab carries bold capitals or one row. Two SVG filters in `site/ink.blood` make its edges rough; the letters stay sharp. Without the filters the edges are straight and nothing is lost.
- A dangerous action is hatched, so it doesn't look like the ordinary red button.
- No shadows on the page, no rounded cards, no gradients but the hatching and the rings of the background.
- The website is set in Open Mono, with its condensed cut for titles, both cut down to the characters it uses. The bar uses the system font on other sites.
- The wordmark is in Anton: QIK in ink, BAR cut out of a red slab. The icon is the Q on the slab.

## Tests

| Command | What |
| --- | --- |
| `bun run test` | Engine, website, server, package (including the budgets) and extensions |
| `bun packages/qikbar/test/browser/run.ts` | The bar in Chrome, or with `BROWSER=firefox` or `webkit`. `DIST` names another build |
| `bun site/browser.ts` | The website on its real server, and another site that loads `q.js` from it |
| `bun extensions/browser.ts` | Every extension in the real bar, with live data |
| `bun site/server/loadtest.ts <port> <pid>` | Malformed requests and load against the server |
| `bun engine/bench.ts` | Search speed, written to `engine/bench.json` for the website |
