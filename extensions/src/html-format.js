const BLOCK = /^(html|head|body|title|meta|link|base|script|style|noscript|template|address|article|aside|blockquote|dd|details|dialog|div|dl|dt|fieldset|figcaption|figure|footer|form|h[1-6]|header|hr|legend|li|main|menu|nav|ol|optgroup|option|p|pre|search|section|summary|table|caption|colgroup|col|tbody|td|tfoot|th|thead|tr|ul)$/
const VOID = /^(base|col|hr|link|meta)$/
/** Open tags that a new one ends: the next <li> closes the last. */
const ENDS = { p: /^p$/, li: /^li$/, dt: /^d[dt]$/, dd: /^d[dt]$/, tr: /^t[rdh]$/, td: /^t[dh]$/, th: /^t[dh]$/, option: /^option$/ }
/** These take no room, so between two words a line break around them would show as a space. */
const HIDDEN = /^(script|style|link|meta|noscript|template)$/
const TOKEN = /<!--[^]*?-->|<(script|style|pre|textarea)\b(?:"[^"]*"|'[^']*'|[^"'>])*>[^]*?<\/\1\s*>|<[/!]?[a-z](?:"[^"]*"|'[^']*'|[^"'>])*>|[^<]+|</gi

/** Breaks lines only around block elements, where spaces don't show. */
function format(html, indent) {
  const lines = []
  const stack = []
  let line = ''
  const put = (text, inline) => text && lines.push({ text, inline, depth: stack.length })
  const flush = () => {
    put(line.trim(), true)
    line = ''
  }
  for (const [token, whole] of html.matchAll(TOKEN)) {
    const name = token.match(/^<\/?([a-z][^\s/>]*)/i)?.[1].toLowerCase()
    if (!name && /^<!d/i.test(token)) put(token)
    else if (token.startsWith('<!--') && !line.trim()) put(token)
    else if (!BLOCK.test(name) || (HIDDEN.test(name) && /\S$/.test(line))) {
      const text = name || token.startsWith('<!') ? token : token.replace(/\s+/g, ' ')
      line += / $|^$/.test(line) ? text.replace(/^ /, '') : text
    } else if (whole) {
      flush()
      put(token)
    } else if (token[1] !== '/') {
      flush()
      while (ENDS[name]?.test(stack.at(-1)?.name)) stack.pop()
      const at = lines.length
      put(token.replace(/("[^"]*"|'[^']*')|\s+/g, (_, quoted) => quoted ?? ' '))
      if (!VOID.test(name) && !token.endsWith('/>')) stack.push({ name, at })
    } else {
      flush()
      const depth = stack.findLastIndex((t) => t.name === name)
      if (depth >= 0) {
        const { at } = stack[depth]
        stack.length = depth
        // <p>Text</p> fits on one line.
        const rest = lines.slice(at + 1)
        const short = lines[at].text + (rest[0]?.text ?? '') + token
        if (!rest[1] && (!rest[0] || (rest[0].inline && short.length < 100))) {
          lines.length = at
          put(short)
          continue
        }
      }
      put(token)
    }
  }
  flush()
  return lines.map((l) => indent.repeat(l.depth) + l.text).join('\n')
}

export default {
  id: 'html-format',
  title: 'HTML Formatter',
  about: 'Indent messy HTML without adding or losing spaces between words.',
  icon: 'code',
  tags: ['Developer'],
  items: [
    {
      title: 'Format HTML',
      keywords: ['pretty', 'beautify', 'indent', 'tidy', 'markup'],
      run: ({ selection }) => ({
        title: 'Format HTML',
        button: 'Format',
        form: [
          { name: 'html', label: 'HTML', type: 'textarea', value: selection },
          { name: 'indent', label: 'Indent', type: 'select', value: '2 spaces', options: ['2 spaces', '4 spaces', 'Tab'] },
        ],
        submit({ html, indent }) {
          if (!/<[a-z!]/i.test(html)) throw new Error('Paste HTML with at least one tag')
          const copy = format(html, ' '.repeat(parseInt(indent)) || '\t')
          return { title: 'Formatted HTML', detail: `~~~~html\n${copy}\n~~~~`, copy }
        },
      }),
    },
  ],
}

export const demo = 'format html'

const same = (html, copies, indent = '2 spaces', preview) => ({ item: 0, then: [{ submit: { html, indent } }, { enter: true, copies, preview }] })
export const tests = [
  same(
    '<nav class="menu"><ul><li><a href="/">Home</a></li><li><a href="/shop">Shop</a></li></ul></nav><main><h1>Fresh bread</h1><p>Baked <b>every</b> morning.</p></main>',
    '<nav class="menu">\n  <ul>\n    <li><a href="/">Home</a></li>\n    <li><a href="/shop">Shop</a></li>\n  </ul>\n</nav>\n<main>\n  <h1>Fresh bread</h1>\n  <p>Baked <b>every</b> morning.</p>\n</main>', '2 spaces', true,
  ),
  same(
    '<!DOCTYPE html><html><head><title>Hi</title><meta charset="utf-8"></head><body><div class="a"><p>One <b>two</b>\n three</p><br></div></body></html>',
    '<!DOCTYPE html>\n<html>\n  <head>\n    <title>Hi</title>\n    <meta charset="utf-8">\n  </head>\n  <body>\n    <div class="a">\n      <p>One <b>two</b> three</p>\n      <br>\n    </div>\n  </body>\n</html>',
  ),
  same('<ul><li>a<li>b</ul>', '<ul>\n\t<li>\n\t\ta\n\t<li>\n\t\tb\n</ul>', 'Tab'),
  same('<div><pre>a\n   b</pre><script>if (a < b) {\n}</script></div>', '<div>\n  <pre>a\n   b</pre>\n  <script>if (a < b) {\n}</script>\n</div>'),
  same('<div><!-- note --><p></p></div>', '<div>\n  <!-- note -->\n  <p></p>\n</div>'),
  same('<p title="a  b"\n   id=x>x  <img src=a>  y</p></div>', '<p title="a  b" id=x>x <img src=a> y</p>\n</div>'),
  // A line break inside <picture> would show as a space.
  same('<p>a<picture><source srcset=b><img src=c></picture>d</p>', '<p>a<picture><source srcset=b><img src=c></picture>d</p>'),
  same('<p>a<script>1</script>b</p>', '<p>a<script>1</script>b</p>'),
  { item: 0, submit: { html: 'plain text' }, fails: 'at least one tag' },
]
