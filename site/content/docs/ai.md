---
title: AI
description: Answers from your own model, which can also run your commands.
group: Guides
order: 10
---

With `ai` set, Tab in the bar asks a question. The model can search your items, run them and read the page. Nothing is sent to a model before someone asks.

## With a key on your server

Point the bar at an address of your own. This is the best way, because the key stays secret:

```ts
import { qikbar } from '@qikbar/qikbar'

qikbar({ ai: '/api/qikbar' })
```

Answer it with `handler`. In Next.js, this is `app/api/qikbar/route.ts`:

```ts
import { claude, handler } from '@qikbar/qikbar/server'
import { currentUser } from '@/lib/auth'

export const POST = handler({
  provider: claude({ key: process.env.ANTHROPIC_API_KEY }),
  system: 'You help people use Acme, a project tracker.',
  authorize: async (request) => !!(await currentUser(request)),
})
```

`currentUser` stands for your own check of who is signed in.

> `authorize` decides who may use your key, and the address refuses everyone without it. `() => true` opens it to all visitors. Then set `limit` as well, to count requests per person.

`npx @qikbar/qikbar init --ai` writes this file for Next.js, Nuxt, SvelteKit, Astro, React Router and SolidStart. There, `authorize` allows everyone while you develop and nobody after that, until you change it.

`handler` returns a function that takes a `Request` and gives a `Response`, so it fits everywhere. With `const answer = handler({ … })`:

| Server | Code |
| --- | --- |
| SvelteKit, Astro, SolidStart | `export const POST = ({ request }: { request: Request }) => answer(request)` |
| React Router | `export const action = ({ request }: { request: Request }) => answer(request)` |
| Nuxt, in `server/api/qikbar.post.ts` | `export default defineEventHandler((event) => answer(toWebRequest(event)))` |
| Hono | `app.post('/api/qikbar', (c) => answer(c.req.raw))` |
| Express | `app.post('/api/qikbar', toNode(answer))` |

`toNode` comes from `@qikbar/qikbar/server` as well. More options of `handler`:

| Option | What it does |
| --- | --- |
| `limit` | Return false to refuse a request, for example after 20 in an hour |
| `origins` | Other sites that may call this address. Its own site always may |
| `limits` | Largest request, longest chat and longest answer |
| `accept` | `{ system: false, tools: false }` ignores instructions and tools from the page |
| `onError` | Gets errors of the provider. Visitors only see "The AI request failed." |

## Choose a model

`claude()`, `openai()` and `gemini()` have a fast default model. Set `model` for another one.

`openai` also talks to servers that speak the same protocol, such as Ollama, LM Studio, OpenRouter and Groq:

```ts
import { handler, openai } from '@qikbar/qikbar/server'

export const POST = handler({
  provider: openai({ url: 'http://localhost:11434/v1', model: 'llama3.3' }),
  authorize: () => process.env.NODE_ENV == 'development',
})
```

For anything else, write an object with a `stream` function: see [AIProvider](/docs/api#aiprovider).

## Without a server

```ts
import { qikbar } from '@qikbar/qikbar'
import { byok } from '@qikbar/qikbar/ai'

qikbar({ ai: byok({ vendors: ['claude', 'openai'] }) })
```

- `byok()` asks each visitor for their own key. It stays in their browser and goes only to the service they picked.
- `chrome()` uses the model built into Chrome. It is private and free, but can only answer questions. `chromeReady()` tells whether it can run.

Never put your own key in code that runs in the browser. Everyone can read it there.

## What the model may do

```ts
import { qikbar } from '@qikbar/qikbar'

qikbar({
  ai: {
    provider: '/api/qikbar',
    name: 'Acme AI',
    system: 'Prices are in euros.',
    suggestions: ['How do I invite someone?', 'Open my latest invoice'],
  },
})
```

The model gets the page's title and path and up to 60 items with its first question. It can then search all items and [sources](/docs/sources), run items and read the text of the page. `act: false` allows none of this, so it only answers.

It asks the visitor before it runs an item whose main action is marked `danger`. Once it has read the page, a record or an outside tool's answer, it asks before every command, because such text could try to steer it. Opening a page of your site never needs a question.

In your own commands, `ctx.ask(prompt)` gives one answer as text:

```ts
import type { Item } from '@qikbar/qikbar'

export const explain: Item = {
  title: 'Explain the selected text',
  icon: 'sparkles',
  run: ({ ask, selection }) => ask(`Explain this in two sentences: ${selection}`),
}
```

## Tools

A tool is a function the model may call, for things that aren't an item:

```ts
import { qikbar } from '@qikbar/qikbar'

qikbar({
  ai: '/api/qikbar',
  tools: [
    {
      name: 'invoices',
      about: 'List the invoices of one year, with their totals.',
      input: { type: 'object', properties: { year: { type: 'number' } }, required: ['year'] },
      run: async ({ year }) => (await fetch(`/api/invoices?year=${year}`)).json(),
    },
    {
      name: 'cancel_plan',
      about: 'Cancel the subscription of the current account.',
      confirm: () => 'Cancel your plan?',
      run: () => fetch('/api/plan', { method: 'DELETE' }).then((res) => (res.ok ? 'Cancelled' : 'It failed')),
    },
  ],
})
```

Tools run in the browser, with the visitor's own session. `confirm` asks them first.

## MCP servers

```ts
import { qikbar } from '@qikbar/qikbar'
import { mcp } from '@qikbar/qikbar/ai'

qikbar({
  ai: {
    provider: '/api/qikbar',
    mcp: [mcp({ url: 'https://mcp.example.com', only: ['search_docs'] })],
  },
})
```

This adds the tools of a server that speaks MCP over HTTP. The browser connects to it, so the server must allow your site with CORS. The bar asks before it uses a tool, unless the server marks it as read-only. It always asks when the model has read something elsewhere, because that text could end up on this server. `headers` can be a function, for tokens that expire.

## Agents in the browser

`webmcp: true` offers your items and tools to AI agents that support [WebMCP](https://github.com/webmachinelearning/webmcp), such as the one in Chrome. They can search and run what is in the bar, and the same questions are asked. In other browsers it does nothing. It works without `ai`.

## Search by meaning

With embeddings, “stop paying” finds “Cancel subscription”. Your server makes them:

```ts
import { handler, openaiEmbeddings } from '@qikbar/qikbar/server'
import { currentUser } from '@/lib/auth'

export const POST = handler({
  embed: openaiEmbeddings({ key: process.env.OPENAI_API_KEY }),
  authorize: async (request) => !!(await currentUser(request)),
})
```

```ts
import { qikbar } from '@qikbar/qikbar'
import { proxyEmbeddings } from '@qikbar/qikbar/ai'

qikbar({ semantic: { embed: proxyEmbeddings('/api/embed') } })
```

One address can do both: give `handler` a `provider` and `embed`. `geminiEmbeddings` works the same way.

Results appear under "Related" once typing pauses. The titles, subtitles, keywords and sections of your items are sent once and the vectors are kept in the browser. After that, each search of three letters or more is sent.
