const TOKEN = /<!--[^]*?-->|<!\[CDATA\[[^]*?]]>|<\?[^]*?\?>|<!DOCTYPE[^>[]*(?:\[[^]*?]\s*)?>|<\/?[^\s<>/!?](?:"[^"]*"|'[^']*'|[^"'<>])*>|[^<]+|</g

const TAG = /^<([\p{L}_:][^\s/>]*(\s+[^\s=/"'<>]+\s*=\s*("[^"]*"|'[^']*'))*\s*\/?|\/[^\s/>]+\s*)>$/u

function parse(xml) {
  const root = { open: '', kids: [], close: '' }
  const stack = [root]
  for (const { 0: token, index } of xml.matchAll(TOKEN)) {
    const top = stack.at(-1)
    const fail = (why) => {
      throw new Error(`Line ${xml.slice(0, index).split('\n').length}: ${why}`)
    }
    const name = token.match(/^<\/?([^\s<>/!?]+)/)?.[1]
    if (token === '<') fail('a < starts no tag. Write &lt; for the character.')
    if (name && !TAG.test(token)) fail(`${token.slice(0, 40)} is not a good tag. Attributes look like name="value".`)
    if (/^(<\/?[^!?]|[^<])/.test(token) && /&(?!#?\w+;)/.test(token)) fail('write &amp; for the character &')
    if (token.startsWith('</')) {
      if (top.name !== name) fail(top.name ? `</${name}> closes <${top.name}>` : `</${name}> closes nothing`)
      top.close = token
      stack.pop()
    } else if (name && !token.endsWith('/>')) {
      const node = { name, open: token, kids: [], close: '' }
      top.kids.push(node)
      stack.push(node)
    } else top.kids.push({ open: token, kids: [], close: '', text: /^([^<]|<!\[)/.test(token) && !!token.trim() })
  }
  if (stack[1]) throw new Error(`<${stack.at(-1).name}> is never closed`)
  if (!root.kids.some((k) => k.name || /^<\w/.test(k.open))) throw new Error('Paste XML that starts with a tag, such as <note>')
  return root.kids
}

const raw = (n) => n.open + n.kids.map(raw).join('') + n.close

function print(nodes, indent, depth = 0) {
  const nl = indent && '\n' + indent.repeat(depth)
  return nodes
    .filter((n) => n.name || n.open.trim())
    .map((n) => {
      // Spaces next to text can matter, so an element that has text stays as it is.
      if (n.kids.some((k) => k.text) || /xml:space=.preserve/.test(n.open)) return nl + raw(n)
      const inner = print(n.kids, indent, depth + 1)
      return nl + n.open + inner + (inner && nl) + n.close
    })
    .join('')
}

export default {
  id: 'xml-format',
  title: 'XML Formatter',
  about: 'Indent or minify XML and find the tag that breaks it.',
  icon: 'code',
  tags: ['Data'],
  items: [
    {
      title: 'Format XML',
      keywords: ['pretty', 'beautify', 'indent', 'minify', 'validate', 'svg', 'rss', 'soap'],
      run: ({ selection }) => ({
        title: 'Format XML',
        button: 'Format',
        form: [
          { name: 'xml', label: 'XML', type: 'textarea', value: selection },
          { name: 'indent', label: 'Indent', type: 'select', value: '2 spaces', options: ['2 spaces', '4 spaces', 'Tab', 'None, minify'] },
        ],
        submit({ xml, indent }) {
          const copy = print(parse(xml), indent === 'Tab' ? '\t' : ' '.repeat(parseInt(indent))).trim()
          return { title: 'Formatted XML', detail: `~~~~xml\n${copy}\n~~~~`, copy }
        },
      }),
    },
  ],
}

export const demo = 'format xml'

const format = (xml, copies, indent = '2 spaces') => ({ item: 0, then: [{ submit: { xml, indent } }, { enter: true, copies }] })
export const tests = [
  { item: 0, then: [{ submit: { xml: '<menu><item id="1"><name>Green tea</name><price>2.50</price></item><item id="2"><name>Scone</name><price>3.20</price></item></menu>', indent: '2 spaces' } }, { enter: true, copies: /^<menu>\n {2}<item id="1">\n {4}<name>Green tea/, preview: true }] },
  format('<?xml version="1.0"?><a><b x="1>0">hi</b><c/><d></d></a>', '<?xml version="1.0"?>\n<a>\n  <b x="1>0">hi</b>\n  <c/>\n  <d></d>\n</a>'),
  format('<p>Some <b>bold</b> text</p>', '<p>Some <b>bold</b> text</p>'),
  format('<a>\n  <!-- note -->\n  <b><![CDATA[1 < 2]]></b>\n</a>\n', '<a><!-- note --><b><![CDATA[1 < 2]]></b></a>', 'None, minify'),
  format('<!DOCTYPE n [<!ENTITY x "y">]><n><m/></n>', '<!DOCTYPE n [<!ENTITY x "y">]>\n<n>\n\t<m/>\n</n>', 'Tab'),
  { selection: '<a/>', item: 0, submit: {}, shows: '<a/>' },
  { item: 0, submit: { xml: '<a>\n<b>\n</a>' }, fails: 'Line 3: </a> closes <b>' },
  { item: 0, submit: { xml: '<a><b/>' }, fails: '<a> is never closed' },
  { item: 0, submit: { xml: '<a>1 < 2</a>' }, fails: 'Line 1: a < starts no tag' },
  { item: 0, submit: { xml: '<a>\n<b x=1/></a>' }, fails: 'Line 2: <b x=1/> is not a good tag' },
  { item: 0, submit: { xml: '<a>Q&A</a>' }, fails: 'write &amp; for the character &' },
  { item: 0, submit: { xml: 'hello' }, fails: 'Paste XML' },
]
