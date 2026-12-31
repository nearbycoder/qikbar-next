/** Writes the API reference from the types and comments of the package. `check.ts` runs it. */

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import ts from '../../packages/qikbar/node_modules/typescript/lib/typescript.js'
import { iconNames } from '../../packages/qikbar/src/icon-names.ts'
import { act } from '../../packages/qikbar/src/labels/en/act.ts'
import { chat } from '../../packages/qikbar/src/labels/en/chat.ts'
import { core } from '../../packages/qikbar/src/labels/en/core.ts'
import { form } from '../../packages/qikbar/src/labels/en/form.ts'
import { store } from '../../packages/qikbar/src/labels/en/store.ts'

const pkg = join(import.meta.dir, '../../packages/qikbar')

/** What the page shows, in reading order. A type that is missing here fails the check. */
const GROUPS: [title: string, file: string, names: string][] = [
  ['Options', 'types', 'Config Theme ThemeName'],
  ['The bar', 'types', 'Bar BarEvent'],
  ['Items', 'types', 'Item Icon Result Arg Action'],
  ['Views', 'types', 'ListView GridView Loader DetailView FormView Field ChatView View'],
  ['Sources', 'types', 'Source'],
  ['Context', 'types', 'Context Store Toast ToastHandle Confirm'],
  ['Extensions', 'types', 'Extension Pref'],
  ['AI', 'types', 'AIConfig Tool ToolProvider AIProvider AIRequest AIEvent Message ToolCall'],
  ['AI providers', 'ai/stream', 'ModelOptions'],
  ['AI providers', 'ai/openai', 'OpenAIOptions'],
  ['AI providers', 'ai/byok', 'ByokOptions'],
  ['AI providers', 'ai/proxy', 'ProxyOptions'],
  ['AI providers', 'ai/mcp', 'MCPOptions'],
  ['AI providers', 'ai/embed', 'EmbedOptions'],
  ['Server', 'server/index', 'HandlerOptions'],
]
/** Exported, but only the registry or the type system needs them. */
const HIDDEN = ['Awaitable', 'Manifest', 'JSONSchema', 'Labels']

const parse = (name: string) => ts.createSourceFile(name + '.ts', readFileSync(join(pkg, 'src', name + '.ts'), 'utf8'), ts.ScriptTarget.Latest, true)

const line = (text: string) => text.replace(/\s+/g, ' ').trim()
const doc = (node: ts.Node) => (ts.getJSDocCommentsAndTags(node).filter(ts.isJSDoc).at(-1)?.comment as string | undefined) ?? ''
const code = (text: string) => '`' + line(text).replace(/\|/g, '\\|') + '`'
const cell = (text: string) => line(text).replace(/\|/g, '\\|')

type Declaration = ts.InterfaceDeclaration | ts.TypeAliasDeclaration

function describe(node: Declaration, all: Map<string, Declaration>): string {
  const file = node.getSourceFile()
  const about = doc(node)
  if (ts.isTypeAliasDeclaration(node)) {
    const type = file.text.slice(node.type.getStart(), node.type.end)
    return `### ${node.name.text}\n\n${about ? about + '\n\n' : ''}\`\`\`ts\ntype ${node.name.text} =${type.includes('\n') && !type.startsWith('{') ? '\n  ' : ' '}${type}\n\`\`\``
  }
  const members: ts.TypeElement[] = []
  const left = new Set<string>()
  const collect = (name: string) => {
    const from = all.get(name.replace(/^Omit<(\w+).*/, '$1'))
    if (!from || !ts.isInterfaceDeclaration(from)) throw new Error(`${node.name.text} extends ${name}, which api.ts can't find`)
    for (const [, key] of name.matchAll(/'(\w+)'/g)) left.add(key!)
    add(from)
  }
  const add = (from: ts.InterfaceDeclaration) => {
    members.push(...from.members)
    for (const clause of from.heritageClauses ?? []) for (const type of clause.types) collect(type.getText())
  }
  add(node)
  const seen = new Set<string>()
  const rows = members.flatMap((m) => {
    const name = m.name!.getText()
    if (seen.has(name) || left.has(name)) return []
    seen.add(name)
    const optional = m.questionToken ? '?' : ''
    let type = ''
    if (ts.isMethodSignature(m)) type = `(${m.parameters.map((p) => p.getText()).join(', ')}) => ${m.type?.getText() ?? 'void'}`
    else if (ts.isPropertySignature(m)) type = m.type!.getText().replace(/\/\*\*[^]*?\*\//g, '')
    return [`| \`${name}${optional}\` | ${code(type)} | ${cell(doc(m))} |`]
  })
  return `### ${node.name.text}\n\n${about ? about + '\n\n' : ''}| Name | Type | Meaning |\n| --- | --- | --- |\n${rows.join('\n')}`
}

/** The names of every value an entry point exports. */
export function exportsOf(program: ts.Program): [entry: string, names: string[]][] {
  const checker = program.getTypeChecker()
  const { exports } = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8'))
  return Object.entries<{ types?: string }>(exports).flatMap(([entry, { types }]) => {
    if (!types) return []
    const file = program.getSourceFile(join(pkg, 'src', types.slice(7).replace('.d.ts', '.ts')))!
    const names = checker.getExportsOfModule(checker.getSymbolAtLocation(file)!).filter((s) => {
      const target = s.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(s) : s
      return target.flags & ts.SymbolFlags.Value && s.name != 'default'
    }).map((s) => s.name)
    return [[entry.replace(/^\./, '@qikbar/qikbar'), names]]
  })
}

export function api(program: ts.Program): string {
  const files = new Map<string, Map<string, Declaration>>()
  for (const [, name] of GROUPS)
    if (!files.has(name))
      files.set(name, new Map(parse(name).statements.filter((s): s is Declaration => ts.isInterfaceDeclaration(s) || ts.isTypeAliasDeclaration(s)).map((s) => [s.name.text, s])))
  const all = new Map([...files.values()].flatMap((f) => [...f]))
  const shown = new Set(GROUPS.flatMap(([, , names]) => names.split(' ')))
  for (const [name, node] of files.get('types')!)
    if (node.modifiers?.length && !shown.has(name) && !HIDDEN.includes(name)) throw new Error(`Add ${name} to GROUPS or HIDDEN in site/content/api.ts`)

  let last = ''
  const types = GROUPS.map(([title, file, names]) => {
    const head = title == last ? '' : `## ${title}\n\n`
    last = title
    return head + names.split(' ').map((name) => describe(files.get(file)!.get(name)!, all)).join('\n\n')
  })
  const words = { ...core, ...act, ...form, ...chat, ...store }

  return `---
title: API reference
description: Every option, method and type of version 1.
group: Reference
order: 30
---

This page is made from the package's types, which your editor shows as well. A \`?\` marks what you may leave out.

## Imports

| Import | Exports |
| --- | --- |
${exportsOf(program).map(([entry, names]) => `| \`${entry}\` | ${names.map((n) => `\`${n}\``).join(', ')} |`).join('\n')}

All types come from \`@qikbar/qikbar\`. With the script tag, the bar is \`window.qikbar\`.

${types.join('\n\n')}

## Icons

These names work wherever there is an \`icon\`:

${iconNames.map((n) => `\`${n}\``).join(', ')}

## Labels

Pass your own text for any of these in \`labels\`:

| Name | English |
| --- | --- |
${Object.entries(words).map(([k, v]) => `| \`${k}\` | ${cell(v)} |`).join('\n')}
`
}
