const SKIP = /^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT|HEAD|SVG)$/i
const APART = /^(P|H\d|UL|OL|DL|TABLE|PRE|BLOCKQUOTE|FIGURE|HR)$/
const LINE = /^(DIV|LI|TR|DT|DD|SECTION|ARTICLE|HEADER|FOOTER|MAIN|NAV|ASIDE|FORM|FIGCAPTION|ADDRESS|CAPTION)$/

// Stand-ins, so that only the spaces and lines that HTML ignores are cleaned up at the end.
const SPACE = '\x01'
const BREAK = '\x02'
const GAP = '\x03'

function read(node, links, pre) {
  if (node.nodeType === 3) return pre ? node.data.replace(/ /g, SPACE).replace(/\n/g, BREAK) : node.data.replace(/\s+/g, ' ')
  const tag = node.nodeName
  if (node.nodeType !== 1 || SKIP.test(tag)) return ''
  if (tag === 'BR') return BREAK
  if (tag === 'IMG') return node.alt
  let text = [...node.childNodes].map((n) => read(n, links, pre || tag === 'PRE')).join('')
  const href = node.getAttribute('href')
  if (links && tag === 'A' && /^(https?|mailto):/.test(href) && href !== text) text += ` (${href})`
  if (tag === 'LI') text = (node.parentNode.nodeName === 'OL' ? node.parentNode.start + [...node.parentNode.children].indexOf(node) + '. ' : '- ') + text.trim()
  if (/^T[DH]$/.test(tag)) return text.trim() + (node.nextElementSibling ? '\t' : '')
  const around = APART.test(tag) ? GAP : LINE.test(tag) ? '\n' : ''
  return around + text + around
}

// Parsed this way, a document runs no scripts and loads nothing.
const plain = (html, links) =>
  read(new DOMParser().parseFromString(html, 'text/html').body, links)
    .replace(/ *\x02 */g, BREAK)
    .replace(/[ \n\x03]*[\n\x03][ \n\x03]*/g, (m) => (m.includes(GAP) ? '\n\n' : '\n'))
    .replaceAll(SPACE, ' ')
    .replaceAll(BREAK, '\n')
    .replace(/^\n+|\s+$/g, '')

export default {
  id: 'strip-html',
  title: 'HTML to Text',
  about: 'Remove the tags from HTML and keep readable text with its line breaks.',
  icon: 'text',
  tags: ['Text'],
  items: [
    {
      title: 'Strip HTML Tags',
      keywords: ['remove', 'html to text', 'plain text', 'clean', 'unescape', 'entities'],
      run: ({ selection }) => ({
        title: 'HTML to Text',
        button: 'Copy Text',
        form: [
          { name: 'html', label: 'HTML', type: 'textarea', value: selection },
          { name: 'links', label: 'Keep link addresses', type: 'checkbox', help: 'In brackets after the link text.' },
        ],
        submit({ html, links }) {
          const copy = plain(html, links)
          if (!copy) throw new Error('This HTML has no text')
          return { copy, toast: `${copy.length.toLocaleString()} characters copied as plain text` }
        },
      }),
    },
  ],
}

export const demo = 'strip html'
const html = `<style>p{}</style><h1>Fish &amp; Chips</h1>
<p>Hot   <b>and</b>
fresh.<br>Daily.</p><ul><li>Cod</li><li><a href="https://a.example/">Hake</a></li></ul><script>alert(1)</script><table><tr><td>a</td><td>b</td></tr></table><pre>x
  y</pre>`
export const tests = /* @__PURE__ */ (() => [
  { item: 0, submit: { html: '<h1>Opening Hours</h1><p>We are open <b>every day</b>.</p><ul><li>Weekdays: 9 to 6</li><li>Weekends: 10 to 4</li></ul>' }, copies: 'Opening Hours\n\nWe are open every day.\n\n- Weekdays: 9 to 6\n- Weekends: 10 to 4', preview: true },
  { item: 0, submit: { html }, copies: 'Fish & Chips\n\nHot and fresh.\nDaily.\n\n- Cod\n- Hake\n\na\tb\n\nx\n  y', shows: 'copied as plain text' },
  { item: 0, submit: { html: '<a href="https://a.example/">Hake</a> <a href="/x">here</a>', links: true }, copies: 'Hake (https://a.example/) here' },
  { name: 'text without tags', item: 0, submit: { html: '1 &lt; 2 &copy;' }, copies: '1 < 2 ©' },
  { name: 'nested blocks and breaks', item: 0, submit: { html: '<div><div>a</div> <div>b</div></div><p>c <br><br> d</p>' }, copies: 'a\nb\n\nc\n\nd' },
  { name: 'numbers and drawings', item: 0, submit: { html: '<ol start="3"><li>a</li><li>b</li></ol><svg><style>.a{}</style><title>x</title></svg>' }, copies: '3. a\n4. b' },
  { item: 0, submit: { html: '<img src="x"><br>' }, fails: 'This HTML has no text' },
  { selection: '<i>a</i>', item: 0, submit: {}, copies: 'a' },
])()
