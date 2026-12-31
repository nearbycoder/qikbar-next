---
title: API reference
description: Every option, method and type of version 1.
group: Reference
order: 30
---

This page is made from the package's types, which your editor shows as well. A `?` marks what you may leave out.

## Imports

| Import | Exports |
| --- | --- |
| `@qikbar/qikbar` | `qikbar` |
| `@qikbar/qikbar/ai` | `claude`, `openai`, `gemini`, `chrome`, `chromeReady`, `proxy`, `byok`, `mcp`, `openaiEmbeddings`, `geminiEmbeddings`, `proxyEmbeddings` |
| `@qikbar/qikbar/server` | `handler`, `claude`, `openai`, `gemini`, `openaiEmbeddings`, `geminiEmbeddings`, `toNode` |
| `@qikbar/qikbar/react` | `Qikbar`, `qikbar`, `useQikbar`, `useIsOpen`, `useItems`, `useSource`, `useExtension` |
| `@qikbar/qikbar/vue` | `qikbar`, `Qikbar`, `useQikbar`, `useIsOpen`, `useItems`, `useSource`, `useExtension` |
| `@qikbar/qikbar/svelte` | `qikbar`, `items`, `start`, `add`, `bar`, `isOpen` |
| `@qikbar/qikbar/solid` | `Qikbar`, `qikbar`, `useQikbar`, `useIsOpen`, `useItems`, `useSource`, `useExtension` |
| `@qikbar/qikbar/element` | `QikbarElement` |
| `@qikbar/qikbar/themes` | `crimson`, `marker`, `ink`, `nord`, `dracula`, `catppuccin`, `tokyoNight`, `rosePine`, `gruvbox`, `solarized`, `github`, `forest`, `ocean`, `ember`, `paper`, `blood`, `chrome`, `glass`, `auto`, `themes` |

All types come from `@qikbar/qikbar`. With the script tag, the bar is `window.qikbar`.

## Options

### Config

The options of `qikbar()`.

| Name | Type | Meaning |
| --- | --- | --- |
| `items?` | `Item[]` | Commands and pages. |
| `sources?` | `Source[]` | Live search results. |
| `use?` | `(Extension \| string)[]` | Extensions: objects, or marketplace ids such as `"weather"`. |
| `tools?` | `Tool[]` | Functions the AI may call. |
| `navigate?` | `(href: string) => void` | Your router's function for changing pages. Default: follow the link. |
| `index?` | `boolean \| string` | Make items from the page. `true` reads the links in `nav`, `header` and `aside`, and finds headings with an `id`; a string is a selector for the links. Both include elements with `data-qikbar`. Default false. |
| `hotkey?` | `string \| string[] \| false` | Opens and closes the bar. Default `"mod+k"`; `mod` is ⌘ on Apple devices and Ctrl elsewhere. |
| `shortcuts?` | `boolean` | Run item shortcuts while the bar is closed. Default true. |
| `placeholder?` | `string` | Text in the empty search box. |
| `recents?` | `boolean` | Show recently used items first, and rank them higher. Default true. |
| `pins?` | `boolean` | Let visitors pin items and give them aliases. Default true. |
| `ai?` | `string \| AIProvider \| AIConfig` | The address of your handler, a provider, or an object with either and settings. |
| `webmcp?` | `boolean` | Offer the items to AI agents in the browser through WebMCP. Default false. |
| `semantic?` | `{ embed(texts: string[], signal: AbortSignal): Promise<number[][]>; threshold?: number }` | Also search by meaning. `embed` turns texts into vectors; `threshold` is the least similarity, by default 0.35. |
| `store?` | `boolean` | Add the marketplace to the bar, so visitors can install extensions. Default false. |
| `registry?` | `string` | Where extensions come from. Default `"https://qikbar.com/x"`. |
| `theme?` | `ThemeName \| Theme` | Default `"marker"`. |
| `mode?` | `'auto' \| 'light' \| 'dark'` | Default `"auto"`: follow the page's `color-scheme`, `.dark` or `data-theme`, then the system. |
| `css?` | `string` | Extra CSS inside the bar. |
| `lang?` | `string` | A language code, such as `"de"`. Default: the page's `lang`. Languages that are not built in show English. |
| `labels?` | `Partial<Labels>` | Your own words for any text in the bar. |
| `inline?` | `Element \| string` | An element or selector to render in, instead of a dialog. |
| `launcher?` | `boolean \| 'touch'` | A floating button that opens the bar. `"touch"` shows it on touch screens only. |
| `id?` | `string` | Prefix for saved data. Default `"qik"`. Give each bar of one site its own. |
| `storage?` | `Pick<Storage, 'getItem' \| 'setItem' \| 'removeItem'> \| null` | Where to save data. Default `localStorage`; `null` forgets everything on reload. |
| `on?` | `(event: BarEvent) => void` | Called with every event. |

### Theme

Values are CSS. Anything you leave out keeps its default.

| Name | Type | Meaning |
| --- | --- | --- |
| `accent?` | `string` | The selected row, the caret and focus rings. |
| `onAccent?` | `string` | Text on `accent`. Default: picked for contrast. |
| `bg?` | `string` | The background. |
| `fg?` | `string` | Text. Borders and quieter text are mixed from it. |
| `danger?` | `string` | Actions that destroy something. |
| `font?` | `string` | A `font-family`. Default: the system's font. |
| `radius?` | `string` | Default `"3px"`. |
| `width?` | `string` | Default `"640px"`. |
| `shader?` | `'blood' \| 'chrome' \| 'glass' \| (string & {})` | Draws the bar with WebGL: `'blood'`, `'chrome'`, `'glass'`, or your own GLSL with a function `vec4 paint(vec2 p)`. It loads only when a theme has one, and draws only while the bar is open. |
| `blur?` | `string` | How much the page shows blurred through a shader that is see-through, such as `"18px"`. |
| `light?` | `Omit<Theme, 'light' \| 'dark'>` | Values for the light appearance only. |
| `dark?` | `Omit<Theme, 'light' \| 'dark'>` | Values for the dark appearance only. |

### ThemeName

The built-in themes. `auto` reads the font, colors and corners from your page.

```ts
type ThemeName =
  | 'auto' | 'crimson' | 'marker' | 'ink' | 'nord' | 'dracula' | 'catppuccin' | 'tokyo-night' | 'rose-pine' | 'gruvbox'
  | 'solarized' | 'github' | 'forest' | 'ocean' | 'ember' | 'paper' | 'blood' | 'chrome' | 'glass'
```

## The bar

### Bar

What `qikbar()` returns.

| Name | Type | Meaning |
| --- | --- | --- |
| `open` | `(options?: { query?: string; view?: View }) => void` | Open the bar, with a search text or a view if you like. |
| `close` | `() => void` |  |
| `toggle` | `() => void` |  |
| `isOpen` | `boolean` |  |
| `add` | `(what: Item \| Item[] \| Source \| Extension \| string, prefs?: Record<string, any>) => () => void` | Add items, a source, an extension or an extension's id. Returns a function that removes it. `prefs` are settings for the extension. |
| `set` | `(config: Partial<Config>) => void` | Change options. Each one you name is replaced, so `items` replaces all items. |
| `push` | `(view: View) => void` | Open a view on top of the current one, and the bar if it is closed. |
| `pop` | `() => void` | Go back one view. |
| `toast` | `(toast: Toast \| string) => ToastHandle` | Show a message, also while the bar is closed. |
| `confirm` | `(question: Confirm \| string) => Promise<boolean>` | Ask a yes or no question. |
| `ask` | `(prompt?: string) => void` | Open an AI chat, and send a first message if there is one. |
| `items` | `() => Item[]` | Everything currently in the main list. |
| `on` | `(handler: (event: BarEvent) => void) => () => void` | Listen to events. Returns an unsubscribe function. |
| `preload` | `() => Promise<void>` | Load the interface now instead of when the browser is idle. |
| `destroy` | `() => void` | Remove the bar and its shortcuts. |

### BarEvent

What happened. `id` in `run` is the item's `id`, or its section and title.

```ts
type BarEvent =
  | { type: 'open' | 'close' }
  | { type: 'search'; query: string; results: number }
  | { type: 'run'; id: string; title: string; via: 'enter' | 'click' | 'shortcut' | 'action' | 'ai' | 'agent' }
  | { type: 'ask'; prompt: string }
  | { type: 'install' | 'uninstall'; id: string }
  | { type: 'error'; message: string }
```

## Items

### Item

A row: a command, a page, a search result.

| Name | Type | Meaning |
| --- | --- | --- |
| `id?` | `string` | Stable id for recents, pins and aliases. Defaults to one made from the section and title. |
| `title` | `string` |  |
| `subtitle?` | `string` | Shown after the title, and searched. |
| `icon?` | `Icon` |  |
| `keywords?` | `string[]` | Words people may type that the title lacks. |
| `section?` | `string` | The heading above the item. |
| `hint?` | `string` | Text shown at the end of the row: a price, a status, a date. |
| `shortcut?` | `string` | Runs the item while the bar is closed: `"mod+shift+d"`, or keys in a row such as `"g s"`. |
| `href?` | `string` | Opens a page. Your own pages go through `navigate`; other sites open in a new tab. |
| `run?` | `(ctx: Context) => Awaitable<Result>` | Runs your code. See `Result` for what it may return. |
| `copy?` | `string` | Text that ↵ copies. Ignored when there is a `run` or `href`. |
| `args?` | `Arg[]` | Values to ask for before `run`. Read them from `ctx.args`. |
| `actions?` | `Action[]` | More to do with the item. They follow its own actions: ⌘↵ runs the second, ⌘. lists all. |
| `detail?` | `string \| (() => Awaitable<string>)` | Markdown for the pane beside a `split` list. |
| `image?` | `string` | Image address, for grids. |
| `when?` | `() => boolean` | Hides the item unless it returns true. Checked each time the bar opens. |
| `quiet?` | `boolean` | Shows the item only in search results. |
| `boost?` | `number` | Ranks the item higher, from 0 to 1. |

### Icon

A built-in icon name (`"search"`), an image address (`https:`, `/`, `./` or `data:image`),
`<svg>` markup you trust, or any other text such as an emoji.

```ts
type Icon = string
```

### Result

What `run` may return:
- nothing: closes the bar, unless `run` opened or changed a view itself
- `false`: keeps it open
- a `View`: opens it
- a string: opens it as Markdown
- `{ copy }`: copies the text, says so and closes
- `{ toast }`: shows a message and closes

```ts
type Result = void | undefined | null | false | string | View | { copy: string; toast?: string } | { toast: string }
```

### Arg

A value asked for in the search box. It arrives as text, and an empty optional one as `""`.

| Name | Type | Meaning |
| --- | --- | --- |
| `name` | `string` |  |
| `placeholder?` | `string` | Default: `name`. |
| `type?` | `'text' \| 'password' \| 'number' \| 'date'` | Default `"text"`. |
| `options?` | `(string \| { title: string; value: string })[]` | Turns the argument into a menu, which starts at the first option. |
| `optional?` | `boolean` |  |

### Action

One thing to do with a row or a view.

| Name | Type | Meaning |
| --- | --- | --- |
| `title` | `string` |  |
| `icon?` | `Icon` |  |
| `shortcut?` | `string` | Works while the bar is open and the row is selected. |
| `run` | `(ctx: Context, item: Item) => Awaitable<Result>` | Returns the same as an item's `run`. |
| `many?` | `(items: Item[], ctx: Context) => Awaitable<Result>` | Runs for all marked rows of a `multi` list. Without it, the action is hidden while rows are marked. |
| `danger?` | `boolean` | Shows the action in red, and makes the AI ask before running it. |

## Views

### ListView

| Name | Type | Meaning |
| --- | --- | --- |
| `list` | `Item[] \| Loader` | Rows, or a function that loads them. |
| `split?` | `boolean` | Show the `detail` of the selected item beside the list. |
| `filter?` | `boolean` | Let the bar search the rows. Default: true for arrays, false for loaders. |
| `wait?` | `number` | Pause in typing before a loader is asked, in ms. Default 120. |
| `empty?` | `string` | Message when there are no rows. |
| `query?` | `string` | Initial search text. |
| `multi?` | `boolean` | Let the user mark several rows and run actions that have `many`. |
| `title?` | `string` | Shown in the header. |
| `placeholder?` | `string` | Text in the empty search box. |
| `actions?` | `Action[]` | Actions for every row, or for the view itself when it has no rows. |
| `onClose?` | `() => void` | Called when the view is left or the bar closes. |

### GridView

| Name | Type | Meaning |
| --- | --- | --- |
| `grid` | `Item[] \| Loader` | Cells, or a function that loads them. Each shows its `image` or `icon`. |
| `columns?` | `number` | Default 5. |
| `filter?` | `boolean` | Let the bar search the rows. Default: true for arrays, false for loaders. |
| `wait?` | `number` | Pause in typing before a loader is asked, in ms. Default 120. |
| `empty?` | `string` | Message when there are no rows. |
| `query?` | `string` | Initial search text. |
| `multi?` | `boolean` | Let the user mark several rows and run actions that have `many`. |
| `title?` | `string` | Shown in the header. |
| `placeholder?` | `string` | Text in the empty search box. |
| `actions?` | `Action[]` | Actions for every row, or for the view itself when it has no rows. |
| `onClose?` | `() => void` | Called when the view is left or the bar closes. |

### Loader

Loads rows as the user types. `ctx.signal` aborts when the query changes.

```ts
type Loader = (query: string, ctx: Context) => Awaitable<Item[]> | AsyncIterable<Item[]>
```

### DetailView

| Name | Type | Meaning |
| --- | --- | --- |
| `detail` | `string \| AsyncIterable<string> \| (() => Awaitable<string \| AsyncIterable<string>>)` | Markdown. An async iterable streams in. |
| `meta?` | `{ label: string; value: string; href?: string }[]` | Facts beside the text. |
| `copy?` | `string` | What ↵ copies. Default: the Markdown source. |
| `title?` | `string` | Shown in the header. |
| `placeholder?` | `string` | Text in the empty search box. |
| `actions?` | `Action[]` | Actions for every row, or for the view itself when it has no rows. |
| `onClose?` | `() => void` | Called when the view is left or the bar closes. |

### FormView

| Name | Type | Meaning |
| --- | --- | --- |
| `form` | `Field[]` |  |
| `button?` | `string` | Text of the button. Default "Submit". |
| `submit` | `(values: Record<string, any>, ctx: Context) => Awaitable<Result>` | Returns the same as an item's `run`. When it throws, the message is shown and the form stays. |
| `title?` | `string` | Shown in the header. |
| `placeholder?` | `string` | Text in the empty search box. |
| `actions?` | `Action[]` | Actions for every row, or for the view itself when it has no rows. |
| `onClose?` | `() => void` | Called when the view is left or the bar closes. |

### Field

| Name | Type | Meaning |
| --- | --- | --- |
| `name` | `string` | The key in the values that `submit` gets. |
| `label?` | `string` | Default: `name`. |
| `type?` | `'text' \| 'textarea' \| 'password' \| 'number' \| 'email' \| 'url' \| 'date' \| 'checkbox' \| 'select'` | Default `"text"`. |
| `placeholder?` | `string` |  |
| `help?` | `string` | A sentence below the field. |
| `value?` | `string \| number \| boolean` | What the field starts with. |
| `options?` | `(string \| { title: string; value: string })[]` | For `select`. |
| `optional?` | `boolean` | Fields are required unless this is true. |
| `check?` | `(value: any, values: Record<string, any>) => string \| void \| undefined` | Return a message to reject the value, or nothing to accept it. |

### ChatView

| Name | Type | Meaning |
| --- | --- | --- |
| `chat` | `string \| true` | First message, or `true` to start empty. |
| `system?` | `string` | Added to the system prompt. |
| `title?` | `string` | Shown in the header. |
| `placeholder?` | `string` | Text in the empty search box. |
| `actions?` | `Action[]` | Actions for every row, or for the view itself when it has no rows. |
| `onClose?` | `() => void` | Called when the view is left or the bar closes. |

### View

```ts
type View = ListView | GridView | DetailView | FormView | ChatView
```

## Sources

### Source

Live results in the main list: records from your API, or answers to what was typed.

| Name | Type | Meaning |
| --- | --- | --- |
| `id?` | `string` |  |
| `title?` | `string` | The heading above the results. |
| `search` | `(query: string, ctx: Context) => Awaitable<Item[]>` | Gets the query without spaces around it. Pass `ctx.signal` to `fetch`. |
| `match?` | `RegExp` | Ask only when the query matches, such as `/^\d+ (km\|mi)$/i`. |
| `min?` | `number` | Shortest query. Default 1. |
| `wait?` | `number` | Pause in typing before asking, in ms. Default 150, or 0 with `match`. |
| `limit?` | `number` | Most results. Default 8. |
| `top?` | `boolean` | Show the results above everything else. |

## Context

### Context

What `run`, `search`, `submit` and tools get.

| Name | Type | Meaning |
| --- | --- | --- |
| `bar` | `Bar` |  |
| `query` | `string` | Search text of the current view. |
| `signal` | `AbortSignal` | Aborts when the view closes or its query changes. |
| `args` | `Record<string, string>` | Values of the item's `args`. |
| `prefs` | `Record<string, any>` | Settings of the extension. |
| `marked` | `Item[]` | Rows marked in a `multi` list. |
| `selection` | `string` | Text that was selected on the page when the bar opened, or `""`. |
| `store` | `Store` | Saved values. Each extension has its own. |
| `push` | `(view: View) => void` | Open a view on top of the current one. |
| `pop` | `() => void` | Go back one view. |
| `render` | `(view: View) => void` | Replace the current view, keeping the search text. |
| `close` | `() => void` |  |
| `go` | `(href: string) => void` | Close the bar and follow a link, as `href` does. |
| `copy` | `(text: string) => Promise<boolean>` | Copy text. Resolves to false when the browser refuses. |
| `toast` | `(toast: Toast \| string) => ToastHandle` | Show a message. |
| `confirm` | `(question: Confirm \| string) => Promise<boolean>` | Ask a yes or no question. |
| `setQuery` | `(query: string) => void` | Change the search text. |
| `ask` | `(prompt: string, options?: { system?: string; signal?: AbortSignal }) => Promise<string>` | One-shot AI answer. Rejects when no AI is configured. |

### Store

Values kept as JSON in the visitor's browser.

| Name | Type | Meaning |
| --- | --- | --- |
| `get` | `(key: string) => T \| undefined` |  |
| `set` | `(key: string, value: unknown) => void` | `undefined` removes the key. |

### Toast

| Name | Type | Meaning |
| --- | --- | --- |
| `title` | `string` |  |
| `kind?` | `'ok' \| 'error' \| 'busy' \| 'info'` | The icon beside the title. |
| `time?` | `number` | How long it stays, in ms; 0 keeps it. Default 2600, 6000 with `undo` or `action`, and 0 for `"busy"`. |
| `undo?` | `() => Awaitable<void>` | Adds an Undo button, also ⌘Z. |
| `action?` | `{ title: string; run(): Awaitable<void> }` | Adds a button. |

### ToastHandle

Changes a toast that is showing.

| Name | Type | Meaning |
| --- | --- | --- |
| `update` | `(toast: Partial<Toast>) => void` |  |
| `hide` | `() => void` |  |

### Confirm

| Name | Type | Meaning |
| --- | --- | --- |
| `title` | `string` |  |
| `message?` | `string` |  |
| `yes?` | `string` | Text of the button that agrees. Default "Confirm". |
| `no?` | `string` | Default "Cancel". |
| `danger?` | `boolean` | Makes the button red, and ↵ then cancels. |

## Extensions

### Extension

Items, sources, AI tools and settings in one portable object.

| Name | Type | Meaning |
| --- | --- | --- |
| `id` | `string` | Lowercase letters, digits and dashes. |
| `title` | `string` |  |
| `about` | `string` | What it does, in one sentence. |
| `icon?` | `Icon` |  |
| `by?` | `string` | Who made it. |
| `tags?` | `string[]` | The first tag is the marketplace category. |
| `prefs?` | `Pref[]` | Settings. Required ones without a value are asked for on first use. Read them from `ctx.prefs`. |
| `items?` | `Item[]` |  |
| `sources?` | `Source[]` |  |
| `tools?` | `Tool[]` |  |
| `setup?` | `(ctx: Context) => void \| (() => void)` | Runs once when added. Return a cleanup function. |

### Pref

A setting of an extension.

```ts
type Pref = Omit<Field, 'check'>
```

## AI

### AIConfig

The `ai` option in full.

| Name | Type | Meaning |
| --- | --- | --- |
| `provider` | `AIProvider \| string` | A provider, or the address of your handler. |
| `system?` | `string` | Added to the system prompt. |
| `name?` | `string` | Name shown in the bar. Default "AI". |
| `act?` | `boolean` | Let the AI run items, search sources and call tools. Default true. |
| `steps?` | `number` | Tool-calling rounds per message. Default 6. |
| `suggestions?` | `string[]` | Questions to start with. |
| `mcp?` | `ToolProvider[]` | MCP servers whose tools the AI may use. |

### Tool

A function the AI may call.

| Name | Type | Meaning |
| --- | --- | --- |
| `name` | `string` | Letters, digits, `_` and `-`. |
| `about` | `string` | Tells the model what it does and when to use it. |
| `input?` | `JSONSchema` | JSON Schema of the input object. |
| `confirm?` | `boolean \| ((input: any) => string \| Promise<string>)` | Ask the visitor first. A function returns the question. |
| `run` | `(input: any, ctx: Context) => Awaitable<unknown>` | What it returns is sent to the model, as JSON unless it is text. |

### ToolProvider

Tools that arrive asynchronously, such as an MCP server's.

| Name | Type | Meaning |
| --- | --- | --- |
| `name` | `string` | Put before the names of its tools. |
| `tools` | `(signal?: AbortSignal) => Promise<Tool[]>` |  |

### AIProvider

Implement this to use any model.

| Name | Type | Meaning |
| --- | --- | --- |
| `id` | `string` |  |
| `model?` | `string` | The model's name, for display. |
| `tools?` | `boolean` | False when the model can't call tools. |
| `setup?` | `(edit?: boolean) => FormView \| undefined` | A form to fill in before the first request, such as an API key. `edit` asks for it again. |
| `stream` | `(request: AIRequest) => AsyncIterable<AIEvent>` |  |

### AIRequest

What a provider gets.

| Name | Type | Meaning |
| --- | --- | --- |
| `messages` | `Message[]` |  |
| `system?` | `string` |  |
| `tools?` | `{ name: string; about: string; input: JSONSchema }[]` |  |
| `signal?` | `AbortSignal` |  |
| `maxTokens?` | `number` |  |

### AIEvent

What a provider sends back: text in pieces, tool calls, then one `done`.

```ts
type AIEvent =
  | { type: 'text'; text: string }
  | { type: 'call'; call: ToolCall }
  | { type: 'done'; message: Message }
  | { type: 'error'; error: string }
```

### Message

A message of a chat.

| Name | Type | Meaning |
| --- | --- | --- |
| `role` | `'user' \| 'assistant' \| 'tool'` |  |
| `content` | `string` |  |
| `calls?` | `ToolCall[]` |  |
| `callId?` | `string` | The call this answers, for `role: "tool"`. |
| `isError?` | `boolean` |  |
| `raw?` | `unknown` | Provider payload replayed as is on the next request (thinking blocks, signatures). |

### ToolCall

A call the model made.

| Name | Type | Meaning |
| --- | --- | --- |
| `id` | `string` |  |
| `name` | `string` |  |
| `input` | `Record<string, unknown>` |  |
| `error?` | `string` | The model sent arguments that don't parse; the call is reported back, not run. |

## AI providers

### ModelOptions

| Name | Type | Meaning |
| --- | --- | --- |
| `key?` | `string` | API key. In a browser everyone can read it: use `proxy()` or `byok()` there. |
| `model?` | `string` |  |
| `url?` | `string` | Base URL of a compatible API or gateway. |
| `effort?` | `string` | How long the model thinks: `"low"`, `"medium"`, `"high"`… Default `"low"` with the default model, otherwise the model's own. |
| `maxTokens?` | `number` |  |
| `headers?` | `Record<string, string>` |  |

### OpenAIOptions

| Name | Type | Meaning |
| --- | --- | --- |
| `id?` | `string` | Name shown in errors. |
| `api?` | `'responses' \| 'chat'` | `"responses"` is OpenAI's own API and the default. `"chat"` is what compatible servers speak, and the default with `url`. |
| `tools?` | `boolean` | Set to false for models that can't call tools. |
| `key?` | `string` | API key. In a browser everyone can read it: use `proxy()` or `byok()` there. |
| `model?` | `string` |  |
| `url?` | `string` | Base URL of a compatible API or gateway. |
| `effort?` | `string` | How long the model thinks: `"low"`, `"medium"`, `"high"`… Default `"low"` with the default model, otherwise the model's own. |
| `maxTokens?` | `number` |  |
| `headers?` | `Record<string, string>` |  |

### ByokOptions

| Name | Type | Meaning |
| --- | --- | --- |
| `vendors?` | `Vendor[]` | Which services to offer. Default: all. |
| `id?` | `string` | `localStorage` key. Default `"qik:key"`. |

### ProxyOptions

| Name | Type | Meaning |
| --- | --- | --- |
| `headers?` | `HeaderSource` |  |
| `credentials?` | `RequestCredentials` | Default `"same-origin"`. |

### MCPOptions

| Name | Type | Meaning |
| --- | --- | --- |
| `url` | `string` |  |
| `name?` | `string` | Prefix for tool names, also shown in questions. Default: from the host name. |
| `headers?` | `HeaderSource` |  |
| `only?` | `string[]` | Offer only these tools. |
| `confirm?` | `boolean \| ((tool: MCPTool) => boolean)` | Ask before running a tool. Default: ask unless the server marks it read-only. The chat always asks when it has read the page, records or another server, because the text could go to this one. |
| `credentials?` | `RequestCredentials` |  |

### EmbedOptions

| Name | Type | Meaning |
| --- | --- | --- |
| `size?` | `number` | Vector length. Default 256, or the model's own with `url`. |
| `key?` | `string` | API key. In a browser everyone can read it: use `proxy()` or `byok()` there. |
| `model?` | `string` |  |
| `url?` | `string` | Base URL of a compatible API or gateway. |
| `headers?` | `Record<string, string>` |  |

## Server

### HandlerOptions

| Name | Type | Meaning |
| --- | --- | --- |
| `provider?` | `AIProvider` | Answers chat requests. |
| `embed?` | `(texts: string[], signal: AbortSignal) => Promise<number[][]>` | Answers `proxyEmbeddings()` requests. |
| `system?` | `string` | Your instructions, placed before the bar's. |
| `authorize` | `(request: Request) => Awaitable<boolean \| Response>` | Who may spend your credit: check the session and return true, false for 401, or your own response. Without it the route is closed. `() => true` opens it to everyone, so set `limit` too. To read the body, use `request.clone()`. |
| `limit?` | `(request: Request) => Awaitable<boolean>` | Return false to answer 429. Count requests per user or address here. |
| `origins?` | `string[]` | Other sites that may call this, such as `https://app.example.com`. The site it runs on always may. |
| `limits?` | `{ bytes?: number messages?: number tokens?: number texts?: number }` |  |
| `accept?` | `{ system?: boolean; tools?: boolean }` | Set to false to ignore the instructions or tools that the page sends. |
| `headers?` | `Record<string, string>` |  |
| `onError?` | `(error: unknown) => void` | What went wrong upstream. Visitors only see "The AI request failed." Default: `console.error`. |

## Icons

These names work wherever there is an `icon`:

`alert`, `archive`, `arrow-down`, `arrow-right`, `arrow-up`, `at`, `atom`, `back`, `bell`, `bolt`, `book`, `bookmark`, `braces`, `briefcase`, `bug`, `building`, `calculator`, `calendar`, `camera`, `car`, `card`, `cart`, `chart`, `chat`, `check`, `chevron`, `clock`, `cloud`, `code`, `coffee`, `command`, `compass`, `convert`, `copy`, `cpu`, `crown`, `database`, `dice`, `dollar`, `download`, `drop`, `edit`, `external`, `eye`, `eye-off`, `file`, `filter`, `fire`, `flag`, `flask`, `folder`, `food`, `game`, `gift`, `git`, `globe`, `grid`, `hash`, `heart`, `help`, `history`, `home`, `image`, `inbox`, `info`, `key`, `keyboard`, `language`, `layers`, `leaf`, `link`, `list`, `lock`, `logout`, `mail`, `map`, `menu`, `mic`, `minus`, `monitor`, `moon`, `more`, `music`, `news`, `package`, `palette`, `pause`, `percent`, `phone`, `pin`, `place`, `plane`, `play`, `plus`, `printer`, `puzzle`, `qr`, `quote`, `refresh`, `robot`, `rocket`, `ruler`, `save`, `scale`, `school`, `search`, `send`, `server`, `settings`, `share`, `shield`, `smile`, `sparkles`, `star`, `stop`, `sun`, `table`, `tag`, `target`, `terminal`, `text`, `thermometer`, `trash`, `trophy`, `undo`, `unlock`, `upload`, `user`, `users`, `video`, `volume`, `wallet`, `wifi`, `wrench`, `x`

## Labels

Pass your own text for any of these in `labels`:

| Name | English |
| --- | --- |
| `placeholder` | Search or run a command… |
| `search` | Search… |
| `results` | Results |
| `empty` | No results |
| `recent` | Recent |
| `pinned` | Pinned |
| `related` | Related |
| `pages` | Pages |
| `commands` | Commands |
| `run` | Run |
| `open` | Open |
| `actions` | Actions |
| `back` | Back |
| `marked` | {x} selected |
| `settings` | Settings |
| `ask` | Ask {x} |
| `reply` | Reply… |
| `noAI` | AI isn’t set up |
| `allow` | Allow |
| `launcher` | Open command bar |
| `store` | Extensions |
| `failed` | Something went wrong |
| `openTab` | Open in new tab |
| `copy` | Copy |
| `copied` | Copied |
| `copyLink` | Copy link |
| `copyFailed` | Couldn’t copy |
| `pin` | Pin |
| `unpin` | Unpin |
| `alias` | Alias |
| `aliasHelp` | Type it to find “{x}” first |
| `aliasTaken` | “{x}” is already in use |
| `removeAlias` | Remove alias |
| `forget` | Forget |
| `mark` | Select |
| `markAll` | Select all |
| `undo` | Undo |
| `cancel` | Cancel |
| `confirm` | Confirm |
| `save` | Save |
| `saved` | Saved |
| `submit` | Submit |
| `required` | Required |
| `optional` | optional |
| `askHint` | Ask a question, or say what to do |
| `stop` | Stop |
| `newChat` | New chat |
| `install` | Install |
| `installed` | Installed |
| `uninstall` | Uninstall |
| `uninstalled` | Uninstalled |
| `installAsk` | Install {x}? |
| `installNote` | Extensions can read and change this page. |
| `tryIt` | Try it |
| `hosts` | Talks to {x} |
| `offline` | You’re offline. Extensions need a connection. |
| `storeFailed` | Couldn’t load extensions from {x} |
