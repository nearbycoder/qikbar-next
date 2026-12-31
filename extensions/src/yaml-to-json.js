let lines, row

const fail = (message) => {
  throw new Error(`Line ${row + 1}: ${message}`)
}

const REFUSED = 'put quotes around this value. Anchors, aliases and tags don’t work.'
const LIST = /^-(\s+|$)/
const KEY = /^(?:("(?:[^"\\]|\\.)*"|'(?:[^']|'')*')|([^\s"'[\]{}#&*!|>%@`,](?:(?!\s#).)*?))\s*:(?=\s|$)/
const COMMENT = /^\s*(#.*)?$/
// Inside brackets: a quoted text, a comment, punctuation or a word.
const TOKEN = /("(?:[^"\\]|\\[^])*"|'(?:[^']|'')*')|#.*|[[\]{},]|:(?=[\s,[\]{}]|$)|(?<=["']\s*):|[^\s,[\]{}](?:[^\s,[\]{}:]|:(?![\s,[\]{}]|$))*/gm

/** Without comments and line breaks. */
const tidy = (text) => text.replace(/\s+#.*/g, '').replace(/\s*\n\s*/g, ' ').trim()

/** Moves to the next line with content and gives its indent, or -1 at the end. */
function peek() {
  while (row < lines.length && COMMENT.test(lines[row])) row++
  const line = lines[row]
  if (line === undefined) return -1
  if (/^ *\t/.test(line)) fail('indent with spaces, not tabs')
  if (/^(---|\.\.\.)(\s|$)/.test(line)) fail('only one document at a time works')
  return line.search(/\S/)
}

function plain(text) {
  if (/^(null|~|)$/i.test(text)) return null
  if (/^(true|false)$/i.test(text)) return /t/i.test(text)
  if (!/^(0x[\da-f]+|0o[0-7]+|[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?)$/i.test(text)) return text
  // Whole numbers too long for JavaScript keep their digits where the browser can write them.
  return /^-?[1-9]\d{15,}$/.test(text) && JSON.rawJSON ? JSON.rawJSON(text) : Number(text)
}

function quoted(text) {
  const fold = (t) => t.replace(/[ \t]*\n[ \t]*/g, '\n').replace(/\n(\n*)/g, (_, more) => more || ' ')
  if (text[0] === "'") return fold(text).slice(1, -1).replaceAll("''", "'")
  try {
    // A backslash at a line end joins the lines without a space.
    return JSON.parse(fold(text.replace(/(?<!\\)\\\n\s*/g, '')).replace(/\\(x..|[^])/g, (all, c) => (c[1] ? '\\u00' + c.slice(1) : { 0: '\\u0000', e: '\\u001b', ' ': ' ' }[c] ?? all)).replace(/[\t\n]/g, (c) => (c > '\t' ? '\\n' : '\\t')))
  } catch {
    fail('unknown backslash code')
  }
}

/** Quotes, [lists] and {maps}, which may go on over several lines. */
function flow(rest) {
  const text = [rest, ...lines.slice(row + 1)].join('\n')
  const tokens = text.matchAll(TOKEN)
  let token, string, start, end
  const next = () => {
    end = start
    do {
      const m = tokens.next().value ?? ['']
      ;[token, string] = m
      start = m.index + token.length
    } while (token[0] === '#')
  }
  const value = () => {
    if (string) {
      const out = quoted(string)
      next()
      return out
    }
    if (!token || /^["']/.test(token)) fail('a quote or bracket is not closed')
    const close = { '[': ']', '{': '}' }[token]
    if (!close) {
      const from = start - token.length
      if (/^[&*!]/.test(token)) fail(REFUSED)
      while (token && !/^[,:[\]{}]$/.test(token)) next()
      return plain(tidy(text.slice(from, end)))
    }
    const items = []
    for (next(); token !== close; ) {
      const key = value()
      let item = close === '}' ? [key, null] : key
      if (token === ':') {
        next()
        item = [key, value()]
        // [a: 1] is short for [{a: 1}].
        if (close === ']') item = Object.fromEntries([item])
      }
      items.push(item)
      if (token === ',') next()
      else if (token !== close) fail(`${close} is missing`)
    }
    next()
    return close === '}' ? Object.fromEntries(items) : items
  }
  next()
  const out = value()
  row += text.slice(0, end).split('\n').length - 1
  if (!COMMENT.test(text.slice(end).split('\n')[0])) fail('there is text after the closing quote or bracket')
  row++
  return out
}

/** Text after | or >. */
function blockText(head, indent) {
  const [, kind, a, size, b] = head.match(/^(.)([+-]?)(\d?)([+-]?)\s*(?:#.*)?$/) ?? fail('put the text below | or >')
  const body = []
  while (++row < lines.length && (!lines[row].trim() || lines[row].search(/\S/) > indent)) body.push(lines[row])
  const by = size ? Math.max(indent, 0) + +size : (body.find((l) => l.trim())?.search(/\S/) ?? 0)
  let [, text, end] = body.map((l) => l.slice(by)).join('\n').match(/^([^]*?)(\n*)$/)
  if (kind === '>') text = text.replace(/^(\S.*)\n(\n*)(?=\S)/gm, (_, line, more) => line + (more || ' '))
  return text + (a + b === '-' ? '' : a + b === '+' ? end + '\n' : text && '\n')
}

/** The value `rest` at the end of the current line, inside something with this indent. */
function scalar(rest, indent) {
  if (/^["'[{]/.test(rest)) return flow(rest)
  if (/^[|>]/.test(rest)) return blockText(rest, indent)
  if (/^([&*!%@`,\]}]|[-?] )/.test(rest)) fail(REFUSED)
  const first = row
  let text = tidy(rest)
  // The text may go on below. Empty lines in it are line breaks.
  for (let from = ++row; peek() > indent; from = ++row) text += ('\n'.repeat(row - from) || ' ') + tidy(lines[row])
  if (/:(\s|$)/.test(text)) {
    row = first
    fail('a value with a colon and a space needs quotes')
  }
  return plain(text)
}

/** What starts at this indent. A list may stand right below its key (`level`); then the next key ends it. */
function node(indent, level) {
  const text = () => lines[row].slice(indent)
  const isList = LIST.test(text())
  const start = isList ? LIST : KEY
  if (!start.test(text())) return scalar(text(), indent - 1)
  const items = []
  for (let next; (next = peek()) >= indent; ) {
    if (level && !LIST.test(text())) break
    const [mark, name, word] = (next === indent && text().match(start)) || fail(`a ${isList ? 'dash' : 'key and a colon'} should be here, or the indent is wrong`)
    const rest = text().slice(mark.length)
    const key = !isList && (name ? quoted(name) : word)
    if (!isList && items.some((x) => x[0] === key)) fail(`${key} is there twice`)
    let value = null
    if (!COMMENT.test(rest)) {
      const inner = indent + mark.length
      if (isList && (LIST.test(rest) || KEY.test(rest))) {
        // “- a: 1” starts a map that goes on below the a.
        lines[row] = ' '.repeat(inner) + rest
        value = node(inner)
      } else value = scalar(rest.trim(), indent)
    } else {
      row++
      const below = peek()
      if (below > indent) value = node(below)
      else if (!isList && below === indent && LIST.test(text())) value = node(below, true)
    }
    items.push(isList ? value : [key, value])
  }
  return isList ? items : Object.fromEntries(items)
}

function convert(yaml) {
  lines = yaml
    .replace(/^\ufeff|(\r?\n\.\.\.\s*|\r?\n)$/g, '')
    .replace(/^([ \t]*(#.*)?\r?\n)*---[ \t]*(#.*)?(\n|$)/, (head) => head.replace(/.+/g, ''))
    .split(/\r?\n/)
  row = 0
  const indent = peek()
  const out = indent < 0 ? null : node(indent)
  if (peek() >= 0) fail('the indent is wrong')
  return JSON.stringify(out, null, 2)
}

export default {
  id: 'yaml-to-json',
  title: 'YAML to JSON',
  about: 'Turn YAML into JSON. Mistakes are shown with their line.',
  icon: 'convert',
  tags: ['Data'],
  items: [
    {
      title: 'Convert YAML to JSON',
      keywords: ['yml', 'config', 'validate', 'kubernetes', 'docker compose'],
      run: ({ selection }) => ({
        title: 'YAML to JSON',
        button: 'Convert',
        form: [{ name: 'text', label: 'YAML', type: 'textarea', value: selection, help: 'As in YAML 1.2, yes and no are text.' }],
        submit({ text }) {
          const copy = convert(text)
          return { title: 'Result', detail: '``````json\n' + copy + '\n``````', copy }
        },
      }),
    },
  ],
}

export const demo = 'yaml to json'
const makes = (text, want, preview) => ({ name: text.trim().slice(0, 30), item: 0, submit: { text }, then: { enter: true, copies: JSON.stringify(want, null, 2), preview } })
const fails = (text, message) => ({ name: text.slice(0, 30), item: 0, submit: { text }, fails: message })
export const tests = /* @__PURE__ */ (() => [
  makes('name: Deploy\non: push\njobs:\n  build:\n    runs-on: ubuntu-latest\n    steps:\n      - run: npm ci\n      - run: npm test\n', { name: 'Deploy', on: 'push', jobs: { build: { 'runs-on': 'ubuntu-latest', steps: [{ run: 'npm ci' }, { run: 'npm test' }] } } }, true),
  makes('# comment\n---\nname: My app # not this\n"on": yes\nurl: http://a.example/#x\nlist:\n- 1\n- two words\n-\n  - x\n  - - y\n- a: 1\n  b:\n    c: null\n  d: ~\nempty:\nlast: -2.5e3\n', {
    name: 'My app', on: 'yes', url: 'http://a.example/#x', list: [1, 'two words', ['x', ['y']], { a: 1, b: { c: null }, d: null }], empty: null, last: -2500,
  }),
  makes('a: |\n  one\n    two\n\n  three\n\nb: >-\n  one\n  two\n\n  three\nc: |+\n  x\n\nd: >\n  x\n    y\n  z\n', { a: 'one\n  two\n\nthree\n', b: 'one two\nthree', c: 'x\n\n', d: 'x\n  y\nz\n' }),
  makes('a: "x\\n\\x41\\e: #"\nb: \'it\'\'s\'\nc: [1, "a, b", [true], {k: v, "q": 2}, z: 0]\nd: {}\ne: [ # note\n  x, y z,\n  3\n]\nf: long # x\n  text here\n\n  end\ng: "two\n  lines \\\n  more"', { a: 'x\nA\u001b: #', b: "it's", c: [1, 'a, b', [true], { k: 'v', q: 2 }, { z: 0 }], d: {}, e: ['x', 'y z', 3], f: 'long text here\nend', g: 'two lines more' }),
  makes('- 0x1F\n- 0o17\n- "12"\n- 2024-01-01\n- .5\n- 1.2.3\n- True\n- -\n- a:b', [31, 15, '12', '2024-01-01', 0.5, '1.2.3', true, [null], 'a:b']),
  makes('{"json": ["is", "yaml", 1.0]}', { json: ['is', 'yaml', 1] }),
  makes('just text\n...\n', 'just text'),
  makes('a: "two\n\n  lines"\nb: \'x\n\n  y\'', { a: 'two\nlines', b: 'x\ny' }),
  { name: 'long number', item: 0, submit: { text: 'id: 12345678901234567890' }, shows: '"id": 12345678901234567890' },
  fails('a: 1\na: 2', 'Line 2: a is there twice'),
  fails('a:\n\tb: 1', 'Line 2: indent with spaces'),
  fails('a: b: c', 'Line 1: a value with a colon'),
  fails('a: *x', 'Line 1: put quotes'),
  fails('a: [!x]', 'aliases and tags don’t work'),
  fails('a: [1, 2\nb: 3', 'Line 1: ] is missing'),
  fails('a: "x\nb: 1', 'Line 1: a quote or bracket is not closed'),
  fails('a:\n    b: 1\n  c: 2', 'Line 3: a key and a colon should be here, or the indent'),
  fails('- a\nb: 1', 'Line 2: a dash should be here'),
  fails('a: 1\n---\nb: 1', 'Line 2: only one document'),
  { selection: 'a: 1', item: 0, submit: {}, shows: '"a": 1' },
])()
