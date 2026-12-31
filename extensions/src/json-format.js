// A string, number or word that JSON allows, or anything else. JSON knows only four kinds of space.
const TOKEN = /[ \t\n\r]*(?:("(?:[^"\\\0-\x1f]|\\(?:["\\/bfnrt]|u[\da-fA-F]{4}))*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?(?![\w.])|(?:true|false|null)\b)|([{}[\],:]|[^ \t\n\r"{}[\],:]+|"|$))/gy

/**
 * Formats without turning the text into values, so long numbers and repeated keys stay as they are.
 * `pad` is the indent, or '' for the smallest form.
 */
function format(text, pad) {
  text = text.replace(/^\ufeff/, '')
  TOKEN.lastIndex = 0
  let at, token, simple
  const next = () => {
    const m = TOKEN.exec(text)
    simple = m[1]
    token = simple ?? m[2]
    at = TOKEN.lastIndex - token.length
  }
  const fail = (wanted) => {
    const before = text.slice(0, at).split('\n')
    const got = !token ? 'the text ends' : token === '"' ? 'a string is not closed, or has a line break or bad escape' : /^[^\S ]/.test(token) ? `there is a space of an unusual kind (U+${token.charCodeAt().toString(16).toUpperCase().padStart(4, '0')})` : `there is ${token.slice(0, 30)}`
    throw new Error(`Line ${before.length}, column ${before.at(-1).length + 1}: ${got}, where ${wanted} should be.${/^['“‘]/.test(token) ? ' Use straight double quotes.' : ''}`)
  }
  const value = (line) => {
    const open = token
    if (open !== '{' && open !== '[') {
      if (!simple) fail('a value')
      next()
      return open
    }
    const close = open === '{' ? '}' : ']'
    const inner = pad && line + pad
    const items = []
    next()
    while (token !== close) {
      let key = ''
      if (close === '}') {
        if (simple?.[0] !== '"') fail(items.length ? 'another key in double quotes' : 'a key in double quotes or }')
        key = token
        next()
        if (token !== ':') fail('a colon')
        key += pad ? ': ' : ':'
        next()
      }
      items.push(key + value(inner))
      if (token === close) break
      if (token !== ',') fail(`a comma or ${close}`)
      next()
      if (token === close) fail(`another ${close === '}' ? 'key' : 'value'}, and not a comma before the end,`)
    }
    next()
    return items.length ? open + inner + items.join(',' + inner) + (pad && line) + close : open + close
  }
  next()
  const out = value('\n')
  if (token) fail('the end')
  return out
}

const STYLES = { '2 spaces': '  ', '4 spaces': '    ', Tabs: '\t', 'One line, smallest': '' }

export default {
  id: 'json-format',
  title: 'JSON Formatter',
  about: 'Format, shrink and check JSON. Mistakes are shown with their line and column.',
  icon: 'braces',
  tags: ['Data'],
  items: [
    {
      title: 'Format JSON',
      keywords: ['pretty print', 'beautify', 'minify', 'validate', 'lint', 'compress', 'indent', 'check'],
      run: ({ selection }) => ({
        title: 'Format JSON',
        button: 'Format',
        form: [
          { name: 'text', label: 'JSON', type: 'textarea', value: selection },
          { name: 'style', label: 'Indent', type: 'select', value: '2 spaces', options: Object.keys(STYLES) },
        ],
        submit({ text, style }) {
          const copy = format(text, STYLES[style])
          return { title: 'Valid JSON', detail: '``````json\n' + copy + '\n``````', copy }
        },
      }),
    },
  ],
}

export const demo = 'format json'
const makes = (text, copies, style = '2 spaces', preview) => ({ name: text.slice(0, 30), item: 0, submit: { text, style }, then: { enter: true, copies, preview } })
const fails = (text, message) => ({ name: text.slice(0, 30), item: 0, submit: { text }, fails: message })
export const tests = /* @__PURE__ */ (() => [
  makes('{"order":1042,"paid":true,"items":[{"name":"Coffee beans","price":14.5},{"name":"Filter paper","price":3.2}],"ship_to":{"city":"Lisbon"}}', '{\n  "order": 1042,\n  "paid": true,\n  "items": [\n    {\n      "name": "Coffee beans",\n      "price": 14.5\n    },\n    {\n      "name": "Filter paper",\n      "price": 3.2\n    }\n  ],\n  "ship_to": {\n    "city": "Lisbon"\n  }\n}', '2 spaces', true),
  makes('{"a":[1,{"b":null}],"c":{},"d":[ ]}', '{\n  "a": [\n    1,\n    {\n      "b": null\n    }\n  ],\n  "c": {},\n  "d": []\n}'),
  makes(' { "id" : 12345678901234567890 , "x": 1.50e3, "a": "\\u00e9 \\"q\\"", "a": true } ', '{"id":12345678901234567890,"x":1.50e3,"a":"\\u00e9 \\"q\\"","a":true}', 'One line, smallest'),
  makes('[[1]]', '[\n\t[\n\t\t1\n\t]\n]', 'Tabs'),
  makes('"just text"', '"just text"'),
  fails('{\n  "a": 1,\n}', 'Line 3, column 1: there is }, where another key'),
  fails('{"a" 1}', 'Line 1, column 6: there is 1, where a colon'),
  fails("{'a': 1}", 'Line 1, column 2: there is \'a\', where a key in double quotes or } should be. Use straight double quotes.'),
  fails('[1 2]', 'column 4: there is 2, where a comma or ]'),
  fails('[01]', 'column 2: there is 01, where a value'),
  fails('["a\nb"]', 'column 2: a string is not closed'),
  fails('{"a": 1', 'column 8: the text ends, where a comma or }'),
  fails('{"a":\u00a01}', 'column 6: there is a space of an unusual kind (U+00A0), where a value'),
  fails('{} {}', 'column 4: there is {, where the end'),
  fails('[True]', 'column 2: there is True, where a value'),
  { selection: '[]', item: 0, submit: {}, shows: ['Valid JSON', '[]'] },
])()
