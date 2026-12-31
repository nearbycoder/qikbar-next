const BASIC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const encode = (text) => text.replace(/[&<>"']/g, (c) => BASIC[c])
// The browser knows all 2,231 names. One at a time, so tags in the text stay text.
const decode = (text) => text.replace(/&(#x[\da-f]+|#\d+|[a-z][a-z\d]*);/gi, (m) => new DOMParser().parseFromString('<p>' + m, 'text/html').body.textContent)

function rows(text) {
  const safe = encode(text)
  const all = [
    ['Decoded', decode(text)],
    ['Encoded', safe],
    ['Encoded, ASCII only', safe.replace(/[^\0-~]/gu, (c) => `&#${c.codePointAt()};`)],
  ]
  return all
    .filter(([, t], i) => (i === 1 || t !== text) && all.findIndex((a) => a[1] === t) === i)
    .map(([hint, copy]) => ({ id: hint, title: copy.slice(0, 250).trim() || '(space)', hint, icon: 'code', copy }))
}

export default {
  id: 'html-entities',
  title: 'HTML Entities',
  about: 'Escape text for HTML, or turn &eacute; and &#39; back into characters.',
  icon: 'code',
  tags: ['Developer'],
  items: [
    {
      title: 'Encode or Decode HTML Entities',
      keywords: ['escape', 'unescape', 'ampersand', 'special characters', 'nbsp'],
      run: ({ selection }) => ({
        title: 'HTML Entities',
        placeholder: 'Text or &eacute; code',
        empty: 'Type or paste text to escape or unescape',
        wait: 0,
        list: (query) => ((query ||= selection) ? rows(query) : []),
      }),
    },
  ],
  sources: [{ title: 'HTML Entity', match: /^&(#x[\da-f]{2,6}|#\d{2,7}|[a-z][a-z\d]{1,30});$/i, search: (query) => rows(query).filter((r) => r.hint === 'Decoded' && !r.copy.endsWith(';')) }],
}

export const demo = '&eacute;'
export const tests = [
  { item: 0, rows: 0, shows: 'Type or paste' },
  { item: 0, type: '<a href="x">Tom & Zoë’s</a>', rows: 2, first: '&lt;a href=&quot;x&quot;&gt;Tom &amp; Zoë’s&lt;/a&gt;', shows: 'Zo&#235;&#8217;s', then: { pick: 0, copies: '&lt;a href=&quot;x&quot;&gt;Tom &amp; Zoë’s&lt;/a&gt;' } },
  { item: 0, type: '&lt;b&gt; &hellip;&#128512;&#x41; <i>&nope;', first: '<b> …😀A <i>&nope;' },
  { selection: 'a\n<b', item: 0, pick: 0, copies: 'a\n&lt;b' },
  { query: '&eacute;', rows: 1, first: 'é', then: { pick: 0, copies: 'é' } },
  { query: '&nbsp;', rows: 1, first: '(space)', then: { pick: 0, copies: '\u00a0' } },
  { query: '&notathing;', rows: 0 },
  { query: 'R&D', rows: 0 },
  { item: 0, type: '<b>Café & bar</b>', rows: 2, first: '&lt;b&gt;Café &amp; bar&lt;/b&gt;', shows: 'Caf&#233;', preview: true },
]
