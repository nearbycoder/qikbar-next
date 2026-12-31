/**
 * Qikbar's public types. Everything is plain data: items, views and extensions
 * are objects you can write by hand, send as JSON or generate.
 */

export type Awaitable<T> = T | Promise<T>

/**
 * A built-in icon name (`"search"`), an image address (`https:`, `/`, `./` or `data:image`),
 * `<svg>` markup you trust, or any other text such as an emoji.
 */
export type Icon = string

// ─── Items ──────────────────────────────────────────────────────────────────

/** A row: a command, a page, a search result. */
export interface Item {
  /** Stable id for recents, pins and aliases. Defaults to one made from the section and title. */
  id?: string
  title: string
  /** Shown after the title, and searched. */
  subtitle?: string
  icon?: Icon
  /** Words people may type that the title lacks. */
  keywords?: string[]
  /** The heading above the item. */
  section?: string
  /** Text shown at the end of the row: a price, a status, a date. */
  hint?: string
  /** Runs the item while the bar is closed: `"mod+shift+d"`, or keys in a row such as `"g s"`. */
  shortcut?: string

  /** Opens a page. Your own pages go through `navigate`; other sites open in a new tab. */
  href?: string
  /** Runs your code. See `Result` for what it may return. */
  run?: (ctx: Context) => Awaitable<Result>
  /** Text that ↵ copies. Ignored when there is a `run` or `href`. */
  copy?: string
  /** Values to ask for before `run`. Read them from `ctx.args`. */
  args?: Arg[]
  /** More to do with the item. They follow its own actions: ⌘↵ runs the second, ⌘. lists all. */
  actions?: Action[]

  /** Markdown for the pane beside a `split` list. */
  detail?: string | (() => Awaitable<string>)
  /** Image address, for grids. */
  image?: string
  /** Hides the item unless it returns true. Checked each time the bar opens. */
  when?: () => boolean
  /** Shows the item only in search results. */
  quiet?: boolean
  /** Ranks the item higher, from 0 to 1. */
  boost?: number
}

/**
 * What `run` may return:
 * - nothing: closes the bar, unless `run` opened or changed a view itself
 * - `false`: keeps it open
 * - a `View`: opens it
 * - a string: opens it as Markdown
 * - `{ copy }`: copies the text, says so and closes
 * - `{ toast }`: shows a message and closes
 */
export type Result = void | undefined | null | false | string | View | { copy: string; toast?: string } | { toast: string }

/** A value asked for in the search box. It arrives as text, and an empty optional one as `""`. */
export interface Arg {
  name: string
  /** Default: `name`. */
  placeholder?: string
  /** Default `"text"`. */
  type?: 'text' | 'password' | 'number' | 'date'
  /** Turns the argument into a menu, which starts at the first option. */
  options?: (string | { title: string; value: string })[]
  optional?: boolean
}

/** One thing to do with a row or a view. */
export interface Action {
  title: string
  icon?: Icon
  /** Works while the bar is open and the row is selected. */
  shortcut?: string
  /** Returns the same as an item's `run`. */
  run(ctx: Context, item: Item): Awaitable<Result>
  /** Runs for all marked rows of a `multi` list. Without it, the action is hidden while rows are marked. */
  many?(items: Item[], ctx: Context): Awaitable<Result>
  /** Shows the action in red, and makes the AI ask before running it. */
  danger?: boolean
}

// ─── Views ──────────────────────────────────────────────────────────────────

/** Loads rows as the user types. `ctx.signal` aborts when the query changes. */
export type Loader = (query: string, ctx: Context) => Awaitable<Item[]> | AsyncIterable<Item[]>

interface ViewBase {
  /** Shown in the header. */
  title?: string
  /** Text in the empty search box. */
  placeholder?: string
  /** Actions for every row, or for the view itself when it has no rows. */
  actions?: Action[]
  /** Called when the view is left or the bar closes. */
  onClose?: () => void
}

interface RowsBase extends ViewBase {
  /** Let the bar search the rows. Default: true for arrays, false for loaders. */
  filter?: boolean
  /** Pause in typing before a loader is asked, in ms. Default 120. */
  wait?: number
  /** Message when there are no rows. */
  empty?: string
  /** Initial search text. */
  query?: string
  /** Let the user mark several rows and run actions that have `many`. */
  multi?: boolean
}

export interface ListView extends RowsBase {
  /** Rows, or a function that loads them. */
  list: Item[] | Loader
  /** Show the `detail` of the selected item beside the list. */
  split?: boolean
}

export interface GridView extends RowsBase {
  /** Cells, or a function that loads them. Each shows its `image` or `icon`. */
  grid: Item[] | Loader
  /** Default 5. */
  columns?: number
}

export interface DetailView extends ViewBase {
  /** Markdown. An async iterable streams in. */
  detail: string | AsyncIterable<string> | (() => Awaitable<string | AsyncIterable<string>>)
  /** Facts beside the text. */
  meta?: { label: string; value: string; href?: string }[]
  /** What ↵ copies. Default: the Markdown source. */
  copy?: string
}

export interface Field {
  /** The key in the values that `submit` gets. */
  name: string
  /** Default: `name`. */
  label?: string
  /** Default `"text"`. */
  type?: 'text' | 'textarea' | 'password' | 'number' | 'email' | 'url' | 'date' | 'checkbox' | 'select'
  placeholder?: string
  /** A sentence below the field. */
  help?: string
  /** What the field starts with. */
  value?: string | number | boolean
  /** For `select`. */
  options?: (string | { title: string; value: string })[]
  /** Fields are required unless this is true. */
  optional?: boolean
  /** Return a message to reject the value, or nothing to accept it. */
  check?: (value: any, values: Record<string, any>) => string | void | undefined
}

export interface FormView extends ViewBase {
  form: Field[]
  /** Text of the button. Default "Submit". */
  button?: string
  /** Returns the same as an item's `run`. When it throws, the message is shown and the form stays. */
  submit(values: Record<string, any>, ctx: Context): Awaitable<Result>
}

export interface ChatView extends ViewBase {
  /** First message, or `true` to start empty. */
  chat: string | true
  /** Added to the system prompt. */
  system?: string
}

export type View = ListView | GridView | DetailView | FormView | ChatView

// ─── Sources ────────────────────────────────────────────────────────────────

/** Live results in the main list: records from your API, or answers to what was typed. */
export interface Source {
  id?: string
  /** The heading above the results. */
  title?: string
  /** Gets the query without spaces around it. Pass `ctx.signal` to `fetch`. */
  search(query: string, ctx: Context): Awaitable<Item[]>
  /** Ask only when the query matches, such as `/^\d+ (km|mi)$/i`. */
  match?: RegExp
  /** Shortest query. Default 1. */
  min?: number
  /** Pause in typing before asking, in ms. Default 150, or 0 with `match`. */
  wait?: number
  /** Most results. Default 8. */
  limit?: number
  /** Show the results above everything else. */
  top?: boolean
}

// ─── Extensions ─────────────────────────────────────────────────────────────

/** Items, sources, AI tools and settings in one portable object. */
export interface Extension {
  /** Lowercase letters, digits and dashes. */
  id: string
  title: string
  /** What it does, in one sentence. */
  about: string
  icon?: Icon
  /** Who made it. */
  by?: string
  /** The first tag is the marketplace category. */
  tags?: string[]
  /** Settings. Required ones without a value are asked for on first use. Read them from `ctx.prefs`. */
  prefs?: Pref[]
  items?: Item[]
  sources?: Source[]
  tools?: Tool[]
  /** Runs once when added. Return a cleanup function. */
  setup?(ctx: Context): void | (() => void)
}

/** A setting of an extension. */
export type Pref = Omit<Field, 'check'>

/** What the registry knows about an extension without loading its code. */
export interface Manifest {
  id: string
  title: string
  about: string
  icon?: Icon
  by?: string
  tags: string[]
  /** Content hash, used as the cache key. */
  v: string
  /** Bytes of the module after Brotli. */
  size: number
  /** Hosts it talks to. */
  net?: string[]
  prefs?: Pref[]
  items?: Pick<Item, 'copy' | 'title' | 'subtitle' | 'icon' | 'keywords' | 'shortcut' | 'args' | 'quiet'>[]
  /** `match` is `[source, flags]`. */
  sources?: { title?: string; match?: [string, string]; min?: number; wait?: number; limit?: number; top?: boolean }[]
  tools?: (Pick<Tool, 'name' | 'about' | 'input'> & { confirm?: boolean })[]
  /** Has a `setup` function, so its code loads when the browser is idle. */
  setup?: true
  /** A query that shows it off. */
  try?: string
}

// ─── Context ────────────────────────────────────────────────────────────────

/** What `run`, `search`, `submit` and tools get. */
export interface Context {
  readonly bar: Bar
  /** Search text of the current view. */
  readonly query: string
  /** Aborts when the view closes or its query changes. */
  readonly signal: AbortSignal
  /** Values of the item's `args`. */
  readonly args: Record<string, string>
  /** Settings of the extension. */
  readonly prefs: Record<string, any>
  /** Rows marked in a `multi` list. */
  readonly marked: Item[]
  /** Text that was selected on the page when the bar opened, or `""`. */
  readonly selection: string
  /** Saved values. Each extension has its own. */
  readonly store: Store
  /** Open a view on top of the current one. */
  push(view: View): void
  /** Go back one view. */
  pop(): void
  /** Replace the current view, keeping the search text. */
  render(view: View): void
  close(): void
  /** Close the bar and follow a link, as `href` does. */
  go(href: string): void
  /** Copy text. Resolves to false when the browser refuses. */
  copy(text: string): Promise<boolean>
  /** Show a message. */
  toast(toast: Toast | string): ToastHandle
  /** Ask a yes or no question. */
  confirm(question: Confirm | string): Promise<boolean>
  /** Change the search text. */
  setQuery(query: string): void
  /** One-shot AI answer. Rejects when no AI is configured. */
  ask(prompt: string, options?: { system?: string; signal?: AbortSignal }): Promise<string>
}

/** Values kept as JSON in the visitor's browser. */
export interface Store {
  get<T = unknown>(key: string): T | undefined
  /** `undefined` removes the key. */
  set(key: string, value: unknown): void
}

export interface Toast {
  title: string
  /** The icon beside the title. */
  kind?: 'ok' | 'error' | 'busy' | 'info'
  /** How long it stays, in ms; 0 keeps it. Default 2600, 6000 with `undo` or `action`, and 0 for `"busy"`. */
  time?: number
  /** Adds an Undo button, also ⌘Z. */
  undo?: () => Awaitable<void>
  /** Adds a button. */
  action?: { title: string; run(): Awaitable<void> }
}

/** Changes a toast that is showing. */
export interface ToastHandle {
  update(toast: Partial<Toast>): void
  hide(): void
}

export interface Confirm {
  title: string
  message?: string
  /** Text of the button that agrees. Default "Confirm". */
  yes?: string
  /** Default "Cancel". */
  no?: string
  /** Makes the button red, and ↵ then cancels. */
  danger?: boolean
}

// ─── AI ─────────────────────────────────────────────────────────────────────

export type JSONSchema = { [key: string]: unknown }

/** A function the AI may call. */
export interface Tool {
  /** Letters, digits, `_` and `-`. */
  name: string
  /** Tells the model what it does and when to use it. */
  about: string
  /** JSON Schema of the input object. */
  input?: JSONSchema
  /** Ask the visitor first. A function returns the question. */
  confirm?: boolean | ((input: any) => string | Promise<string>)
  /** What it returns is sent to the model, as JSON unless it is text. */
  run(input: any, ctx: Context): Awaitable<unknown>
}

/** A call the model made. */
export interface ToolCall {
  id: string
  name: string
  input: Record<string, unknown>
  /** The model sent arguments that don't parse; the call is reported back, not run. */
  error?: string
}

/** A message of a chat. */
export interface Message {
  role: 'user' | 'assistant' | 'tool'
  content: string
  calls?: ToolCall[]
  /** The call this answers, for `role: "tool"`. */
  callId?: string
  isError?: boolean
  /** Provider payload replayed as is on the next request (thinking blocks, signatures). */
  raw?: unknown
}

/** What a provider gets. */
export interface AIRequest {
  messages: Message[]
  system?: string
  tools?: { name: string; about: string; input: JSONSchema }[]
  signal?: AbortSignal
  maxTokens?: number
}

/** What a provider sends back: text in pieces, tool calls, then one `done`. */
export type AIEvent =
  | { type: 'text'; text: string }
  | { type: 'call'; call: ToolCall }
  | { type: 'done'; message: Message }
  | { type: 'error'; error: string }

/** Implement this to use any model. */
export interface AIProvider {
  id: string
  /** The model's name, for display. */
  model?: string
  /** False when the model can't call tools. */
  tools?: boolean
  /** A form to fill in before the first request, such as an API key. `edit` asks for it again. */
  setup?(edit?: boolean): FormView | undefined
  stream(request: AIRequest): AsyncIterable<AIEvent>
}

/** Tools that arrive asynchronously, such as an MCP server's. */
export interface ToolProvider {
  /** Put before the names of its tools. */
  name: string
  tools(signal?: AbortSignal): Promise<Tool[]>
}

/** The `ai` option in full. */
export interface AIConfig {
  /** A provider, or the address of your handler. */
  provider: AIProvider | string
  /** Added to the system prompt. */
  system?: string
  /** Name shown in the bar. Default "AI". */
  name?: string
  /** Let the AI run items, search sources and call tools. Default true. */
  act?: boolean
  /** Tool-calling rounds per message. Default 6. */
  steps?: number
  /** Questions to start with. */
  suggestions?: string[]
  /** MCP servers whose tools the AI may use. */
  mcp?: ToolProvider[]
}

// ─── Config ─────────────────────────────────────────────────────────────────

/** Values are CSS. Anything you leave out keeps its default. */
export interface Theme {
  /** The selected row, the caret and focus rings. */
  accent?: string
  /** Text on `accent`. Default: picked for contrast. */
  onAccent?: string
  /** The background. */
  bg?: string
  /** Text. Borders and quieter text are mixed from it. */
  fg?: string
  /** Actions that destroy something. */
  danger?: string
  /** A `font-family`. Default: the system's font. */
  font?: string
  /** Default `"3px"`. */
  radius?: string
  /** Default `"640px"`. */
  width?: string
  /**
   * Draws the bar with WebGL: `'blood'`, `'chrome'`, `'glass'`, or your own GLSL with a function `vec4 paint(vec2 p)`.
   * It loads only when a theme has one, and draws only while the bar is open.
   */
  shader?: 'blood' | 'chrome' | 'glass' | (string & {})
  /** How much the page shows blurred through a shader that is see-through, such as `"18px"`. */
  blur?: string
  /** Values for the light appearance only. */
  light?: Omit<Theme, 'light' | 'dark'>
  /** Values for the dark appearance only. */
  dark?: Omit<Theme, 'light' | 'dark'>
}

/** The built-in themes. `auto` reads the font, colors and corners from your page. */
export type ThemeName =
  | 'auto' | 'crimson' | 'marker' | 'ink' | 'nord' | 'dracula' | 'catppuccin' | 'tokyo-night' | 'rose-pine' | 'gruvbox'
  | 'solarized' | 'github' | 'forest' | 'ocean' | 'ember' | 'paper' | 'blood' | 'chrome' | 'glass'

/** The options of `qikbar()`. */
export interface Config {
  /** Commands and pages. */
  items?: Item[]
  /** Live search results. */
  sources?: Source[]
  /** Extensions: objects, or marketplace ids such as `"weather"`. */
  use?: (Extension | string)[]
  /** Functions the AI may call. */
  tools?: Tool[]

  /** Your router's function for changing pages. Default: follow the link. */
  navigate?: (href: string) => void
  /**
   * Make items from the page. `true` reads the links in `nav`, `header` and `aside`, and finds headings with an `id`;
   * a string is a selector for the links. Both include elements with `data-qikbar`. Default false.
   */
  index?: boolean | string

  /** Opens and closes the bar. Default `"mod+k"`; `mod` is ⌘ on Apple devices and Ctrl elsewhere. */
  hotkey?: string | string[] | false
  /** Run item shortcuts while the bar is closed. Default true. */
  shortcuts?: boolean
  /** Text in the empty search box. */
  placeholder?: string
  /** Show recently used items first, and rank them higher. Default true. */
  recents?: boolean
  /** Let visitors pin items and give them aliases. Default true. */
  pins?: boolean

  /** The address of your handler, a provider, or an object with either and settings. */
  ai?: string | AIProvider | AIConfig
  /** Offer the items to AI agents in the browser through WebMCP. Default false. */
  webmcp?: boolean
  /** Also search by meaning. `embed` turns texts into vectors; `threshold` is the least similarity, by default 0.35. */
  semantic?: { embed(texts: string[], signal: AbortSignal): Promise<number[][]>; threshold?: number }

  /** Add the marketplace to the bar, so visitors can install extensions. Default false. */
  store?: boolean
  /** Where extensions come from. Default `"https://qikbar.com/x"`. */
  registry?: string

  /** Default `"marker"`. */
  theme?: ThemeName | Theme
  /** Default `"auto"`: follow the page's `color-scheme`, `.dark` or `data-theme`, then the system. */
  mode?: 'auto' | 'light' | 'dark'
  /** Extra CSS inside the bar. */
  css?: string
  /** A language code, such as `"de"`. Default: the page's `lang`. Languages that are not built in show English. */
  lang?: string
  /** Your own words for any text in the bar. */
  labels?: Partial<Labels>

  /** An element or selector to render in, instead of a dialog. */
  inline?: Element | string
  /** A floating button that opens the bar. `"touch"` shows it on touch screens only. */
  launcher?: boolean | 'touch'

  /** Prefix for saved data. Default `"qik"`. Give each bar of one site its own. */
  id?: string
  /** Where to save data. Default `localStorage`; `null` forgets everything on reload. */
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null
  /** Called with every event. */
  on?: (event: BarEvent) => void
}

/** What happened. `id` in `run` is the item's `id`, or its section and title. */
export type BarEvent =
  | { type: 'open' | 'close' }
  | { type: 'search'; query: string; results: number }
  | { type: 'run'; id: string; title: string; via: 'enter' | 'click' | 'shortcut' | 'action' | 'ai' | 'agent' }
  | { type: 'ask'; prompt: string }
  | { type: 'install' | 'uninstall'; id: string }
  | { type: 'error'; message: string }

// ─── Bar ────────────────────────────────────────────────────────────────────

/** What `qikbar()` returns. */
export interface Bar {
  /** Open the bar, with a search text or a view if you like. */
  open(options?: { query?: string; view?: View }): void
  close(): void
  toggle(): void
  readonly isOpen: boolean
  /** Add items, a source, an extension or an extension's id. Returns a function that removes it. `prefs` are settings for the extension. */
  add(what: Item | Item[] | Source | Extension | string, prefs?: Record<string, any>): () => void
  /** Change options. Each one you name is replaced, so `items` replaces all items. */
  set(config: Partial<Config>): void
  /** Open a view on top of the current one, and the bar if it is closed. */
  push(view: View): void
  /** Go back one view. */
  pop(): void
  /** Show a message, also while the bar is closed. */
  toast(toast: Toast | string): ToastHandle
  /** Ask a yes or no question. */
  confirm(question: Confirm | string): Promise<boolean>
  /** Open an AI chat, and send a first message if there is one. */
  ask(prompt?: string): void
  /** Everything currently in the main list. */
  items(): Item[]
  /** Listen to events. Returns an unsubscribe function. */
  on(handler: (event: BarEvent) => void): () => void
  /** Load the interface now instead of when the browser is idle. */
  preload(): Promise<void>
  /** Remove the bar and its shortcuts. */
  destroy(): void
}

/** Every text in the bar. `{x}` is filled in. */
export interface Labels {
  placeholder: string
  search: string
  results: string
  empty: string
  failed: string
  recent: string
  pinned: string
  related: string
  pages: string
  commands: string
  run: string
  open: string
  openTab: string
  copy: string
  copied: string
  copyLink: string
  copyFailed: string
  actions: string
  back: string
  pin: string
  unpin: string
  alias: string
  aliasHelp: string
  aliasTaken: string
  removeAlias: string
  forget: string
  mark: string
  markAll: string
  marked: string
  undo: string
  cancel: string
  confirm: string
  submit: string
  save: string
  saved: string
  required: string
  optional: string
  settings: string
  ask: string
  askHint: string
  reply: string
  stop: string
  newChat: string
  noAI: string
  allow: string
  launcher: string
  store: string
  install: string
  installed: string
  uninstall: string
  uninstalled: string
  installAsk: string
  installNote: string
  tryIt: string
  hosts: string
  offline: string
  storeFailed: string
}
