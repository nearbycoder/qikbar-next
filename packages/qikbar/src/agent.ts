/** The bar as tools for a model: the chat and WebMCP share this. */

import type { Owner, UI } from './internal.js'
import type { DetailView, GridView, Item, JSONSchema, ListView, Tool, View } from './types.js'

export interface AgentTool {
  name: string
  about: string
  input: JSONSchema
  /** Only looks things up. */
  reads?: boolean
  /** Asks the user first. */
  asks?: boolean
  /** What the user sees while it runs. */
  step(input: any): string
  run(input: any, signal: AbortSignal): Promise<string>
}

const line = (text: string) => text.replace(/\s+/g, ' ').trim()
const cut = (text: string, max: number) => (text.length > max ? text.slice(0, max) + '…' : text)
const valueOf = (option: string | { value: string }) => (typeof option === 'string' ? option : option.value)

/** Models send arguments that don't fit the schema now and then. This catches the common cases. */
function misfit(schema: any, input: any): string | undefined {
  for (const key of schema?.required ?? []) if (input[key] === undefined) return `Missing "${key}".`
  for (const key in input) {
    const { type } = schema?.properties?.[key] ?? {}
    if (/^(string|number|boolean)$/.test(type) && typeof input[key] !== type) return `"${key}" must be a ${type}.`
  }
}

export function agent(ui: UI, via: 'ai' | 'agent') {
  /** Items the model has seen. It refers to them by position. */
  const seen: Item[] = []
  /** Where the model read text that could steer it: a server's name, or `*` for the page, a record or more than one place. */
  let exposed: string | undefined
  // Agents in the browser guard themselves: `untrustedContentHint` tells them what to doubt.
  const read = (from = '*') => { if (via === 'ai') exposed = (exposed ?? from) === from ? from : '*' }

  /**
   * Ask the user, showing what would be sent, and throw if they say no. Values are quoted, so none can pose as another line.
   * ↵ means no once something may be steering the model.
   */
  const allow = async (title: string, yes: string, input: object, signal: AbortSignal, note?: string, danger = !!exposed) => {
    const sure = await ui.confirm({
      title, message: [note, ...Object.entries(input).filter(([, v]) => v !== '').map(([k, v]) => `${k}: ${cut(`${JSON.stringify(v)}`, 200)}`)].filter(Boolean).join('\n'), yes, danger,
    })
    signal.throwIfAborted()
    if (!sure) throw new Error('The user said no.')
  }

  const row = (item: Item) => {
    let id = seen.indexOf(item)
    if (id < 0) id = seen.push(item) - 1
    return `${id} ${line([
      item.title, item.subtitle && `- ${item.subtitle}`, item.section && `[${item.section}]`, item.hint,
      item.args && `args: ${item.args.map((a) => a.name + (a.optional ? '?' : '') + (a.options ? ` (${a.options.map(valueOf).join('|')})` : '')).join(', ')}`,
    ].filter(Boolean).join(' '))}`
  }
  const rows = (items: Item[]) => items.map(row).join('\n')

  const text = (value: unknown) => cut(typeof value === 'string' ? value : (JSON.stringify(value) ?? 'Done.'), 16000)

  /** Every tool goes through here, whoever made it. */
  const wrap = (tool: Tool, owner?: Owner, server?: string): AgentTool => {
    const prefix = server ?? owner?.ext?.id
    const name = ((prefix ? prefix + '__' : '') + tool.name).replace(/[^\w-]/g, '_').slice(0, 64)
    return {
      name,
      about: tool.about,
      input: { type: 'object', properties: {}, ...tool.input },
      asks: !!tool.confirm,
      step: () => line(tool.name.replace(/[_-]+/g, ' ')),
      async run(input, signal) {
        const wrong = misfit(tool.input, input)
        if (wrong) throw new Error(wrong)
        // What was read on the page or from one server must not reach another server unseen.
        if (tool.confirm || (server && exposed && exposed !== server))
          await allow(typeof tool.confirm === 'function' ? await tool.confirm(input) : `${ui.t('allow')}: ${name}`, ui.t('allow'), input, signal)
        read(server)
        return text(await tool.run(input, ui.context(owner, undefined, signal)))
      },
    }
  }

  const find: AgentTool = {
    name: 'find',
    about: 'Search the pages, commands and records of this site. Returns an item per line, id first. An empty query lists all.',
    input: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] },
    reads: true,
    step: (input) => `${ui.t('search')} “${input.query ?? ''}”`,
    async run({ query = '' }, signal) {
      const all = ui.items()
      const found = query ? await ui.find(String(query), signal, 12) : all
      // Records can hold text that visitors wrote.
      if (found.some((item) => !all.includes(item))) read()
      return text(rows(found) || 'Nothing found.')
    },
  }

  const run: AgentTool = {
    name: 'run',
    about: 'Open a page or run a command by its id. Opening a page can end this chat, so do it last.',
    input: { type: 'object', properties: { id: { type: 'integer' }, args: { type: 'object' } }, required: ['id'] },
    step: (input) => seen[input.id]?.title ?? ui.t('run'),
    async run({ id, args = {} }, signal) {
      const item = seen[id]
      if (!item) throw new Error('No item has this id.')
      args = Object.fromEntries(Object.entries(args).map(([k, v]) => [k, String(v)]))
      for (const { name, optional, options } of item.args ?? [])
        if (args[name] ? options && !options.map(valueOf).includes(args[name]) : !optional) throw new Error(`Ask the user for: ${name}.`)
        // What the form sends when it is left alone.
        else args[name] ??= valueOf(options?.[0] ?? '')
      // Actions are known only once the code for them is loaded, and this loads it.
      await ui.settle(false, ui.context())
      const { title = ui.t('run'), danger } = ui.actions(item)[0] ?? {}
      const plain = item.href && !item.run && new URL(item.href, location.href).origin === location.origin
      if (danger || (exposed && !plain)) await allow(`${title}: ${item.title}?`, title, args, signal, item.subtitle, true)
      const result = await ui.run(item, via, args)
      if (result === false) return 'The user may have to fill in a form.'
      if (!result) return item.href ? `Opened ${item.href}` : 'Done.'
      const { toast, copy, list, grid = list, detail } = result as Partial<{ toast: string; copy: string } & ListView & GridView & DetailView>
      if (toast && copy == null) return text(toast)
      read()
      if (typeof result === 'string') return text(result)
      if (copy != null && !detail) {
        await ui.context().copy(copy)
        return text(`Copied: ${copy}`)
      }
      if (ui.isOpen) ui.push(result as View)
      else ui.open({ view: result as View })
      return text(`The user now sees the result.\n${Array.isArray(grid) ? rows(grid) : typeof detail === 'string' ? detail : ''}`)
    },
  }

  const page: AgentTool = {
    name: 'page',
    about: 'Read the text of the page the user is looking at.',
    input: { type: 'object', properties: {} },
    reads: true,
    step: () => document.title || location.pathname,
    async run() {
      read()
      const main = document.querySelector<HTMLElement>('main,[role=main],article') ?? document.body
      return text(`${document.title}\n${location.pathname}\n\n${main.innerText.replace(/\n{3,}/g, '\n\n')}`)
    },
  }

  return { rows, wrap, find, run, page, own: () => ui.tools().map((t) => wrap(t.tool, t.owner)) }
}
