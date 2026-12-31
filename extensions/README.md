# Writing an extension

One file, `src/<id>.js`. It exports a plain object and imports nothing.

```sh
bun extensions/new.ts text-case "Change Case" Text   # start from a working file
bun extensions/test.ts text-case                     # check and test one (no id: all)
bun extensions/preview.ts                            # update its preview on the website
bun extensions/build.ts                              # write dist/
bun extensions/browser.ts text-case --shots /tmp/x   # try the demo in Chrome, after a build
bun extensions/live.ts weather                       # check that a live API answers browsers
```

The types are in [`packages/qikbar/src/types.ts`](../packages/qikbar/src/types.ts), the icon names in [`icons.ts`](../packages/qikbar/src/icons.ts) and [`icons-more.ts`](../packages/qikbar/src/icons-more.ts).

## What makes one good

- It does one job. Two jobs are two extensions.
- It answers at once. If the query already says what is wanted, answer in the main list with a source. If not, open a list that changes as you type.
- ↵ does what people came for, usually copying the result. Everything else is an action.
- Wrong input gets a sentence that says what to type: `throw new Error('Enter a number from 1 to 1000')`.
- An empty list says what to type or why there is nothing: `empty: 'Type a package name'`.
- Text is plain and short. Titles are commands (“Generate Password”). No exclamation marks.
- It keeps to itself: no tracking, no API key unless it is a `prefs` field of type `password`, no request before the user asks for something.
- It is small. The median is under 0.9 KB, and no extension may be over 4 KB. Use `Intl`, `URL`, `crypto` and CSS before writing code or tables.

## The file

```js
export default {
  id: 'reverse-text',                    // same as the file name
  title: 'Reverse Text',                 // unique, up to 32 characters
  about: 'Copy text back to front.',     // one sentence, under 90 characters, ends with a period
  icon: 'text',                          // a built-in name, or one emoji
  tags: ['Text'],                        // the first is the category
  items: [
    {
      title: 'Reverse Text',             // unique across all extensions
      keywords: ['backwards', 'mirror'], // words people type that the title lacks
      args: [{ name: 'text', placeholder: 'Text' }],
      run: ({ args }) => ({ copy: [...args.text].reverse().join('') }),
    },
  ],
}

export const demo = 'reverse text'       // a query that shows it off
export const tests = [{ item: 0, args: { text: 'abc' }, copies: 'cba' }]
```

Categories: Developer, Text, Data, Math, Design, Page, Time, Productivity, Money, Science, Knowledge, Language, Live, Health, Fun.

An item without an `icon` gets the extension's. Mark secondary items `quiet: true`, so they show up only in searches. `demo`, `tests`, `live`, `net` and `allow` never ship.

A row or item does one of three things on ↵: `copy: 'text'` copies it, `href: 'https://…'` opens it, `run` runs code. Prefer `copy` and `href`: they are shorter, and the footer then says “Copy” or “Open”.

### What `run` returns

| Return | The bar |
| --- | --- |
| `{ copy: 'text' }`, `{ copy, toast }` | copies, says so, closes |
| `{ toast: 'Done' }` | says so, closes |
| `{ list }`, `{ grid }`, `{ detail }`, `{ form }` | opens that view |
| `'# Markdown'` | opens it as a detail view |
| nothing, or a value that is none of these | closes, unless `run` opened or changed a view itself |
| `false` | stays open |

An error thrown in `run`, in a list function or in `submit` is shown to the user, so write its message for them.

## Patterns

### Instant answer

```js
sources: [
  {
    title: 'Color',
    match: /^#([\da-f]{3}|[\da-f]{6})$/i,
    top: true,
    search: (query) => [{ id: 'rgb', title: rgb(query), hint: 'RGB', icon: 'palette', copy: rgb(query) }],
  },
]
```

`match` decides when your code runs, and even whether it is downloaded, so make it exact: anchored with `^` and `$`, and silent for ordinary words. `query` is trimmed. Return `[]` when it isn't yours after all. If it throws, people see the message only when nothing else is found. A source without `match` runs on every key: only for data you already have, never with `fetch`. Example: [`colors.js`](src/colors.js).

### Convert as you type

```js
run: () => ({
  title: 'Change Case',
  placeholder: 'Type or paste text',
  empty: 'Type some text to see it in nine cases',
  wait: 0,
  list: (query) => (query ? rows(query) : []),
})
```

A `list` function runs on every change and does its own filtering. An array is filtered by the bar. Give rows an `id` when their titles can be equal. Example: [`text-case.js`](src/text-case.js).

### Command with arguments

```js
args: [
  { name: 'length', placeholder: 'Length (20)', type: 'number', optional: true },
  { name: 'symbols', options: ['With symbols', 'Letters and digits'] },
],
run({ args }) {
  const length = Number(args.length || 20)
  if (!(length >= 8 && length <= 256)) throw new Error('Choose a length from 8 to 256')
```

Values are always text, and an empty optional one is `''`. A menu starts at its first option, so put the default there. Optional arguments come last. Example: [`password.js`](src/password.js).

### List with a side pane

`split: true` shows `detail` (Markdown) of the selected row. A function is called only when its row is selected: `detail: () => load(id)`. Examples: [`npm.js`](src/npm.js), [`page-outline.js`](src/page-outline.js).

### Form

```js
run: () => ({
  button: 'Save Bookmark',
  form: [
    { name: 'url', label: 'Link', type: 'url', check: (v) => (v.startsWith('https:') ? '' : 'Start the link with https://') },
    { name: 'tags', label: 'Tags', optional: true },
  ],
  submit(values, ctx) {
    ctx.store.set('all', [values, ...(ctx.store.get('all') ?? [])])
    return { toast: 'Bookmark saved' }
  },
})
```

Text fields are text (`''` when empty), a checkbox is true or false, an empty number is `undefined`. Use a `textarea` field for input with several lines. Example: [`bookmarks.js`](src/bookmarks.js).

### Page tool

`document` and `location` are the page itself. Touch them only inside functions: the file also loads where there is no page. Undo what you change, with a second run or an `undo` on the toast. Example: [`dark-mode.js`](src/dark-mode.js).

The page's selection is gone once the bar has focus, so read `ctx.selection`: the text that was selected when the bar opened, or `''`.

### Live data

```js
placeholder: 'Package name',
empty: 'Type a package name',
wait: 200,
async list(query, { signal }) {
  if (!query.trim()) return []
  const res = await fetch(`https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(query)}`, { signal })
  if (!res.ok) throw new Error('npm is not answering. Try again in a minute.')
  return (await res.json()).objects.map(row)
}
```

The bar shows that it is loading. Always pass `signal` and `encodeURIComponent`. Name the service in the error. Use only services that need no key and send CORS headers, and export a sample request: `export const live = 'https://…'`. For headers or POST: `{ url, method, headers, body }`.

The hosts it talks to are shown before installing. They are read from the source: URLs that reach `fetch`, also through a constant or a helper function, and in `icon`, `image` and Markdown images. If a host is computed or comes from an answer, add `export const net = ['*.wikipedia.org']`. Examples: [`hacker-news.js`](src/hacker-news.js), [`currency.js`](src/currency.js) (one request per day's rates), [`wikipedia.js`](src/wikipedia.js).

### Settings

```js
prefs: [
  { name: 'tool', label: 'Package manager', type: 'select', value: 'npm', options: ['npm', 'pnpm'] },
  { name: 'token', label: 'Access token', type: 'password', optional: true, help: 'Raises the limit.' },
]
```

Read them from `ctx.prefs`. `value` is the default. One without a value that isn't `optional` is asked for before the first run. Example: [`github.js`](src/github.js).

### Saved data

`ctx.store.get(key)` and `ctx.store.set(key, value)` keep JSON in this browser, for this extension only. `undefined` removes a key. `get` gives a copy, so call `set` after changing it. The key `prefs` is taken. After a change, show the new list with `ctx.render(view)` and return `false`.

### Timers and things that keep running

```js
setup(ctx) {
  schedule(ctx)
  return () => clearTimeout(timer)
}
```

`setup` runs once when the page loads. Its code is then downloaded on every page, so use it only when you must. Return a function that stops everything. Example: [`timer.js`](src/timer.js).

A list that updates by itself is an async generator:

```js
async *list(query, { signal }) {
  while (!signal.aborted) {
    yield rows()
    await new Promise((done) => setTimeout(done, 1000))
  }
}
```

## Tests

A test is an object: what the user does, and what should happen. Time, randomness, `fetch`, the clipboard and the page are simulated, so tests are instant and always give the same result.

```js
export const tests = [
  { query: '#22d3ee', rows: 4, shows: 'rgb(34 211 238)', then: { pick: 0, copies: '#22d3ee' } },
  { query: '#1234', rows: 0 },
  { item: 'Convert', args: { color: 'reddish' }, fails: 'Enter a color' },
  { mock: { 'https://api.example.com/': { hits: [] } }, item: 0, type: 'zig', shows: 'No stories' },
]
```

Each test starts with a new page and freshly loaded code. Steps run in the order of these tables. `then` takes one more step or an array of them, and continues in the same bar.

**What the user does**

| Key | |
| --- | --- |
| `before` | A function that prepares the page: `({ document, window }) => …` |
| `emit` | Send a bar event: `{ type: 'open' }` |
| `query` | Type in the main list. Only rows from your sources are shown and counted. |
| `item`, `args` | Run an item, by index or title |
| `tool`, `input` | Call an AI tool |
| `back` | Go back one view |
| `type` | Type in the open list |
| `select` | Move to a row, by index, title or regex. A title may be partial; a full match wins. |
| `mark` | Mark rows of a `multi` list: `[0, 'Zig']` |
| `pick`, `args` | Move to a row and press ↵ |
| `action` | Run an action of the selected row or the view, by title |
| `enter` | Press ↵: run the selected row, or copy a detail view |
| `submit` | Fill in and send the form: `{ url: 'https://…' }`. Other fields keep their values. |
| `undo` | Press Undo on the last toast |
| `wait` | Let this many ms pass |

**What should happen**

| Key | |
| --- | --- |
| `copies` | This was copied: text, a regex, or a function |
| `shows`, `hides` | Text or a regex, or an array of them, found (or not) in what is on screen: titles, subtitles, hints, details, forms, questions, toasts |
| `rows`, `min` | Exact, or least, number of rows |
| `first` | Title of the first row |
| `returns` | What `run` or the tool returned. Objects may leave keys out. |
| `opens` | A link that was followed |
| `downloads` | A file name, or `{ name, text }` |
| `stores` | Saved data. Objects may leave keys out; `undefined` means the key is gone. |
| `fails` | Part of the error message shown to the user |
| `closed` | Whether the bar closed |
| `preview` | `true` shows this step on the website. Without it, `preview.ts` picks the best one. |
| `check` | A function for anything else: `({ document, window, rows, text, view, store, requests, bar }) => …`. Return false or a message to fail. |

**The surroundings**, on the test itself

| Key | |
| --- | --- |
| `mock` | Answers for `fetch`, by the start of the URL or `'/regex/'`. The first that fits is used. An object or array is JSON, text is text, a number is a status, an `Error` is a lost connection, a function gets `(url, init)` and returns any of these. A request without an answer fails the test. |
| `prefs`, `store` | Settings and saved data to start with |
| `now`, `tz` | The time (default `2026-01-15T12:00:00Z`, a Thursday) and time zone (UTC). The language is `en-US`. |
| `seed` | Seed for `Math.random` and `crypto` |
| `html`, `url` | The page (default empty, `https://site.example/page`) |
| `selection` | Text selected on the page, for `ctx.selection` |
| `clipboard` | What `navigator.clipboard.readText()` gives |
| `confirm` | Answer to `ctx.confirm` (default true) |
| `ask` | Answer of `ctx.ask`; without it there is no AI |
| `site` | Items of the site itself, for `bar.items()` |
| `raw` | Allow words like `NaN` and `undefined` on screen |
| `name` | A name for the output |

Put mocks used by several tests in a `const` above them. No-break spaces from `Intl` count as plain spaces.

**Always checked**

- Every item and tool has a test. Every source has one that gives rows and one it ignores.
- If it uses `fetch`, a test covers a failed request.
- Every row does something, ids are unique, links are safe, icons exist, and a list that can be empty has `empty`.
- No `undefined`, `NaN`, `[object Object]` or `Invalid Date` on screen.
- Every item is also run with nonsense. It may throw an `Error` with a message, but not crash.
- No globals, running intervals or busy toasts are left behind.

`allow` lifts a rule with a real reason, for example `export const allow = ['localStorage']` in a storage viewer. It works for `localStorage`, `sessionStorage`, `indexedDB`, `cookie`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `write`, `execCommand`, `open`, `writeText`, `console`, `XMLHttpRequest`, `alert`, `confirm`, `prompt`. Imports, `eval`, `http:` URLs and more than 4 KB of minified code are never allowed.

`happy-dom` has no layout or canvas: sizes are 0. Stub what you need in `before`, and look at it once with `browser.ts`.

## The tools

- `meta.ts` reads, checks and describes extensions. `harness.js` is the simulated bar. `self-test.ts` checks both with broken extensions.
- `build.ts` writes `dist/x/<id>.js`, `dist/x/index.json`, `dist/x/src/<id>.js` for `qikbar add` and, for the website, `dist/catalog.json` (each manifest plus `category`, `demo` and `source`).
- `preview.ts` writes `previews/previews.json`: what each extension shows in its best test. It is kept in the repository, and CI checks that it is up to date. `shots.ts` takes the pictures of extensions that change the page.
- `EXT_SRC` and `EXT_DIST` point the tools at other folders.
