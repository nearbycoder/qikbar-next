/** Attributes become "@name", text next to them "#text", and repeated tags a list. */
function read(el) {
  const out = {}
  for (const a of el.attributes) out['@' + a.name] = a.value
  for (const kid of el.children) {
    const value = read(kid)
    const name = kid.nodeName
    out[name] = !Object.hasOwn(out, name) ? value : Array.isArray(out[name]) ? [...out[name], value] : [out[name], value]
  }
  const text = [...el.childNodes].filter((n) => n.nodeType === 3 || n.nodeType === 4).map((n) => n.data).join('').trim()
  if (!Object.keys(out).length) return text
  if (text) out['#text'] = text
  return out
}

export default {
  id: 'xml-to-json',
  title: 'XML to JSON',
  about: 'Turn XML such as feeds, sitemaps and SOAP answers into JSON.',
  icon: 'convert',
  tags: ['Data'],
  items: [
    {
      title: 'Convert XML to JSON',
      keywords: ['parse', 'rss', 'sitemap', 'soap', 'transform'],
      run: ({ selection }) => ({
        title: 'XML to JSON',
        button: 'Convert',
        form: [{ name: 'xml', label: 'XML', type: 'textarea', value: selection, help: 'Attributes become "@name". Repeated tags become a list.' }],
        submit({ xml }) {
          const doc = new DOMParser().parseFromString(xml.trim(), 'application/xml')
          const wrong = doc.querySelector('parsererror')?.textContent
          if (wrong) throw new Error('This is not valid XML: ' + (wrong.match(/line \d+.*|Error: .*/)?.[0].replace('Error: ', '') ?? 'check the tags'))
          const root = doc.documentElement
          const copy = JSON.stringify({ [root.nodeName]: read(root) }, null, 2)
          return { title: 'JSON', detail: `~~~~json\n${copy}\n~~~~`, copy }
        },
      }),
    },
  ],
}

export const demo = 'xml to json'

const json = (xml, value) => ({ item: 0, then: [{ submit: { xml } }, { enter: true, copies: JSON.stringify(value, null, 2) }] })
export const tests = [
  json('<note n="7"><to>Ann &amp; Bo</to><tag>a</tag><tag>b</tag><tag>c</tag><empty/></note>', { note: { '@n': '7', to: 'Ann & Bo', tag: ['a', 'b', 'c'], empty: '' } }),
  json('<?xml version="1.0"?>\n<a href="x">Text</a>', { a: { '@href': 'x', '#text': 'Text' } }),
  json('<a>just text</a>', { a: 'just text' }),
  { item: 0, submit: { xml: '<a><b></a>' }, fails: /not valid XML: line 1 at column \d+/ },
  {
    item: 0,
    submit: { xml: '<book lang="en"><title>Dracula</title><author>Bram Stoker</author><year>1897</year><genre>Horror</genre><genre>Gothic</genre></book>' },
    shows: ['"@lang": "en"', '"title": "Dracula"', '"Gothic"'],
    then: { enter: true, copies: /^{\n  "book"/, preview: true },
  },
]
