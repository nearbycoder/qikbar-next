const ESCAPES = { b: '\b', t: '\t', n: '\n', f: '\f', r: '\r', e: '\x1b', '"': '"', '\\': '\\' }

function parse(text) {
  text = text.replaceAll('\r\n', '\n').replace(/^\ufeff/, '')
  let at = 0
  const fail = (why) => {
    throw new Error(`Line ${text.slice(0, at).split('\n').length}: ${why}`)
  }
  /** Read a sticky pattern here, or nothing. */
  const eat = (re) => {
    re.lastIndex = at
    const m = re.exec(text)
    if (m) at = re.lastIndex
    return m
  }
  at = text.search(/[\0-\x08\x0b-\x1f\x7f]/)
  if (at >= 0) fail('there is a control character')
  at = 0
  const blank = () => eat(/(?:[ \t\n]|#[^\n]*)*/y)
  const string = () => {
    const m = eat(/"""\n?((?:\\[^]|[^\\])*?)"""("{0,2})|'''\n?([^]*?)'''('{0,2})|"((?:\\.|[^"\\\n])*)"|'([^'\n]*)'/y)
    if (!m) return
    const raw = m[1] === undefined ? m[5] : m[1] + m[2]
    return raw === undefined
      ? (m[6] ?? m[3] + m[4])
      : raw.replace(/\\(?:[ \t]*\n\s*|x([\da-fA-F]{2})|u([\da-fA-F]{4})|U([\da-fA-F]{8})|([^]))/g, (all, x, u, U, c) => {
          const code = x ?? u ?? U
          const n = parseInt(code, 16)
          if (n > 0x10ffff || (n >= 0xd800 && n < 0xe000)) fail(`${all} is not a character`)
          return code ? String.fromCodePoint(n) : c ? (ESCAPES[c] ?? fail(`${all} is not an escape`)) : ''
        })
  }
  const path = () => {
    const keys = []
    do {
      eat(/[ \t]*/y)
      if (eat(/(?="""|''')/y)) fail('a key fits on one line')
      keys.push(string() ?? eat(/[\w-]+/y)?.[0] ?? fail('expected a key'))
      eat(/[ \t]*/y)
    } while (eat(/\./y))
    return keys
  }
  const table = () => Object.create(null)
  const closed = new WeakSet()
  /** Tables made by keys with dots, and the table they were written in. */
  const dotted = new WeakMap()
  /** Walk down, making tables on the way. The last table of a list counts. */
  const walk = (from, keys, home) => {
    for (const k of keys) {
      if (home && !(k in from)) dotted.set((from[k] = table()), home)
      let to = (from[k] ??= table())
      if (home && Object(to) === to && dotted.get(to) !== home) fail(`${k} already has a value`)
      if (Array.isArray(to) && !closed.has(to)) to = to.at(-1)
      if (Object(to) !== to || closed.has(to)) fail(`${k} already has a value`)
      from = to
    }
    return from
  }
  const pair = (into) => {
    const keys = path()
    const last = keys.pop()
    if (!eat(/=[ \t]*/y)) fail(`expected = after ${last}`)
    const home = walk(into, keys, into)
    if (last in home) fail(`${last} is set twice`)
    home[last] = value()
  }
  const value = () => {
    const text = string()
    if (text !== undefined) return text
    if (eat(/\[/y)) {
      const out = []
      closed.add(out)
      for (blank(); !eat(/]/y); blank()) {
        out.push(value())
        blank()
        if (!eat(/,/y) && !eat(/(?=])/y)) fail('expected , or ] in a list')
      }
      return out
    }
    if (eat(/\{/y)) {
      const out = table()
      for (blank(); !eat(/}/y); blank()) {
        pair(out)
        blank()
        if (!eat(/,/y) && !eat(/(?=})/y)) fail('expected , or } in a table')
      }
      closed.add(out)
      return out
    }
    const word = eat(/\d{4}-\d\d-\d\d(?:[Tt ]\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:[Zz]|[+-]\d\d:\d\d)?)?|\d\d:\d\d(?::\d\d(?:\.\d+)?)?|[\w.+-]+/y)?.[0] ?? fail('expected a value')
    if (/^(true|false)$/.test(word)) return word === 'true'
    const [, date, d, h, zone] = word.match(/^(?:(\d{4}-\d\d-(\d\d)))?[Tt ]?(\d\d:\d\d(?::\d\d)?)?(?:\.\d+)?[Zz]?(?:[+-](\d\d:\d\d))?$/) ?? []
    if (date || h) {
      const time = (t = '00:00') => /^([01]\d|2[0-3])(:[0-5]\d)+$/.test(t)
      if ((date && new Date(date + 'T00:00Z').getUTCDate() !== +d) || !time(h) || !time(zone)) fail(`${word} is not a date or time`)
      return word
    }
    if (/^[+-]?(inf|nan)$/.test(word)) return word
    if (!/^([+-]?(0|[1-9](_?\d)*)(\.\d(_?\d)*)?([eE][+-]?\d(_?\d)*)?|0x[\da-fA-F](_?[\da-fA-F])*|0o[0-7](_?[0-7])*|0b[01](_?[01])*)$/.test(word)) fail(`${word} is not a value. Put text in quotes.`)
    const n = Number(word.replaceAll('_', ''))
    // JSON numbers lose digits past 2^53.
    return /^[+-]?\d[\d_]*$/.test(word) && !Number.isSafeInteger(n) ? word.replaceAll('_', '') : n
  }

  const root = table()
  const defined = new WeakSet()
  let here = root
  for (blank(); at < text.length; blank()) {
    const list = eat(/\[\[/y)
    if (list || eat(/\[/y)) {
      const keys = path()
      const last = keys.pop()
      if (!eat(list ? /]]/y : /]/y)) fail('expected ]')
      const home = walk(root, keys)
      if (list) {
        const all = (home[last] ??= [])
        if (!Array.isArray(all) || closed.has(all)) fail(`${last} is not a list of tables`)
        all.push((here = table()))
      } else {
        if (Array.isArray(home[last])) fail(`${last} is a list already`)
        here = walk(home, [last])
        if (defined.has(here) || dotted.has(here)) fail(`[${[...keys, last].join('.')}] appears twice`)
        defined.add(here)
      }
    } else pair(here)
    if (!eat(/[ \t]*(#[^\n]*)?(\n|$)/y)) fail('expected the end of the line')
  }
  return root
}

export default {
  id: 'toml-to-json',
  title: 'TOML to JSON',
  about: 'Turn TOML such as Cargo.toml or pyproject.toml into JSON, and check it.',
  icon: 'convert',
  tags: ['Data'],
  items: [
    {
      title: 'Convert TOML to JSON',
      keywords: ['parse', 'cargo', 'pyproject', 'config', 'validate'],
      run: ({ selection }) => ({
        title: 'TOML to JSON',
        button: 'Convert',
        form: [{ name: 'toml', label: 'TOML', type: 'textarea', value: selection, help: 'Dates and very long numbers become text, because JSON has no such values.' }],
        submit({ toml }) {
          const copy = JSON.stringify(parse(toml), null, 2)
          return { title: 'JSON', detail: `~~~~json\n${copy}\n~~~~`, copy }
        },
      }),
    },
  ],
}

export const demo = 'toml to json'

const toml = (toml, value, preview) => ({ item: 0, then: [{ submit: { toml } }, { enter: true, copies: JSON.stringify(value, null, 2), preview }] })
const fails = (toml, message) => ({ item: 0, submit: { toml }, fails: message })
export const tests = [
  toml('title = "Weather app"\n\n[server]\nport = 8080\nhosts = ["alpha", "beta"]\n\n[cache]\nenabled = true\nminutes = 15', { title: 'Weather app', server: { port: 8080, hosts: ['alpha', 'beta'] }, cache: { enabled: true, minutes: 15 } }, true),
  toml('# app\ntitle = "TOML \\u00e9\\U0001F600"\n[owner]\nborn = 1979-05-27T07:32:00Z\nok = true # yes\n[a."b.c".d]\nn = 1_000\nx = 0xff\nf = -1.5e3', { title: 'TOML é😀', owner: { born: '1979-05-27T07:32:00Z', ok: true }, a: { 'b.c': { d: { n: 1000, x: 255, f: -1500 } } } }),
  toml('[[p]]\nname = \'a\\b\'\n[p.x]\ny = 1\n[[p]]\ntags = [ "x", # one\n  "y", ]\npt = { x = 1, "y z" = [[1], []], k.l = 2 }', { p: [{ name: 'a\\b', x: { y: 1 } }, { tags: ['x', 'y'], pt: { x: 1, 'y z': [[1], []], k: { l: 2 } } }] }),
  toml('s = """\nRoses \\\n   are "red"\n"""\nl = \'\'\'C:\\x\'\'\'\nbig = 9223372036854775807\ni = inf\nt = 07:32:00', { s: 'Roses are "red"\n', l: 'C:\\x', big: '9223372036854775807', i: 'inf', t: '07:32:00' }),
  fails('a = 1\na = 2', 'Line 2: a is set twice'),
  fails('[a]\nb = 1\n[a]', 'Line 3: [a] appears twice'),
  fails('name = Bob', 'Bob is not a value. Put text in quotes'),
  fails('a = 1 b = 2', 'expected the end of the line'),
  fails('d = 2026-02-30', '2026-02-30 is not a date or time'),
  fails('t = 25:00:00', '25:00:00 is not a date'),
  fails('a.b = 1\n[a]\nc = 2', 'Line 2: [a] appears twice'),
  fails('[a.b]\nx = 1\n[a]\nb.y = 2', 'Line 4: b already has a value'),
  toml('a.b = 1\na.c.d = 2\n[x]\ny.z = 1\n[x.y.w]\nq = """say "hi""""', { a: { b: 1, c: { d: 2 } }, x: { y: { z: 1, w: { q: 'say "hi"' } } } }),
  fails('x = 012', '012 is not a value'),
  fails('a = { b = 1 }\na.c = 2', 'a already has a value'),
]
