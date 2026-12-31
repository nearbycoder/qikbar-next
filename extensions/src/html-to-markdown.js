const SKIP = /^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT|HEAD|IFRAME|SVG)$/i
const BLOCK = /^(ADDRESS|ARTICLE|ASIDE|BLOCKQUOTE|DD|DIV|DL|DT|FIGCAPTION|FIGURE|FOOTER|FORM|H[1-6]|HEADER|HR|MAIN|NAV|OL|P|PRE|SECTION|TABLE|UL)$/
const AROUND = { STRONG: '**', B: '**', EM: '_', I: '_', DEL: '~~', S: '~~' }

// Line breaks in code and from <br> are marked until the end, so that tidying up leaves them alone.
const CODE = '\x02'
const BREAK = '\x03'

const block = (text) => `\n\n${text}\n\n`
// A single space at the start of a line is left over from HTML; two or more are an indent.
const tidy = (text) => text.replace(/ *([\n\x03])(?: (?! ))?/g, '$1').replace(/\n{3,}/g, '\n\n').replace(/^[\s\x03]+|[\s\x03]+$/g, '')

function table(node) {
  const rows = [...node.rows].map((r) => [...r.cells].map((c) => tidy(inside(c)).replace(/[\n\x02\x03]+/g, ' ').replaceAll('|', '\\|')))
  if (!rows.length) return ''
  const width = Math.max(...rows.map((r) => r.length))
  const lines = rows.map((r) => `| ${Array.from({ length: width }, (_, i) => r[i] ?? '').join(' | ')} |`)
  lines.splice(1, 0, `|${' --- |'.repeat(width)}`)
  return block(lines.join('\n'))
}

const inside = (node) => [...node.childNodes].map(convert).join('')

function convert(node) {
  if (node.nodeType === 3) return node.data.replace(/\s+/g, ' ').replace(/[\\`*_[\]<]/g, '\\$&')
  const tag = node.nodeName
  if (node.nodeType !== 1 || SKIP.test(tag)) return ''
  if (tag === 'BR') return BREAK
  if (tag === 'HR') return block('---')
  // Longer than any row of backticks in the code.
  const fence = tag === 'PRE' && (node.textContent.match(/`{3,}/g) ?? ['``']).sort().at(-1) + '`'
  if (fence) return block(fence + (node.innerHTML.match(/class="[^"]*\blang(?:uage)?-([\w+#-]+)/)?.[1] ?? '') + CODE + node.textContent.replace(/\n$/, '').replaceAll('\n', CODE) + CODE + fence)
  if (tag === 'CODE') {
    const code = node.textContent
    return code.includes('`') ? `\`\` ${code} \`\`` : code && `\`${code}\``
  }
  if (tag === 'IMG') return node.getAttribute('src') ? `![${node.alt.replace(/[[\]]/g, '\\$&')}](${node.getAttribute('src')})` : ''
  if (tag === 'TABLE') return table(node)
  if (/^[OU]L$/.test(tag)) {
    let n = Number(node.getAttribute('start') ?? 1)
    const items = [...node.children].map((li) => {
      const mark = tag === 'OL' ? `${n++}. ` : '- '
      // A nested list follows its item without an empty line.
      return mark + tidy(inside(li)).replace(/\n\n(?=(?:- |\d+\. ))/g, '\n').replace(/[\n\x02\x03](?!\n)/g, '$&' + ' '.repeat(mark.length))
    })
    return block(items.join('\n'))
  }

  const text = inside(node)
  if (/^H\d$/.test(tag)) return block('#'.repeat(tag[1]) + ' ' + tidy(text).replace(/[\n\x03]+/g, ' '))
  if (tag === 'BLOCKQUOTE') return block('> ' + tidy(text).replace(/[\n\x02\x03]/g, '$&> '))
  if (!text.trim()) return text && ' '
  // Marks must touch the words, so spaces move outside.
  const wrap = (open, close) => text.replace(/^(\s*)([^]*?)(\s*)$/, (_, a, words, b) => a + open + words + close + b)
  if (AROUND[tag]) return wrap(AROUND[tag], AROUND[tag])
  if (tag === 'A' && node.getAttribute('href')) {
    // The text of a link is one line, also when it holds a heading or paragraphs.
    const link = `[${tidy(text).replace(/^#+ /gm, '').replace(/[\n\x02\x03]+/g, ' ')}](${node.getAttribute('href').replace(/[ ()]/g, (c) => '%' + c.charCodeAt().toString(16))})`
    return text.includes('\n\n') ? block(link) : text.replace(/^(\s*)[^]*?(\s*)$/, (_, a, b) => a + link + b)
  }
  // A paragraph that starts with #, - or 1. is no heading or list.
  if (tag === 'P') return block(text.replace(/^\s*(\d*)([#>+.)-])(?=[\s#>])/, '$1\\$2'))
  return BLOCK.test(tag) ? block(text) : text
}

export default {
  id: 'html-to-markdown',
  title: 'HTML to Markdown',
  about: 'Convert HTML with links, lists, tables and code to Markdown.',
  icon: 'code',
  tags: ['Text'],
  items: [
    {
      title: 'Convert HTML to Markdown',
      keywords: ['md', 'turndown', 'transform', 'tags'],
      run: ({ selection }) => ({
        title: 'HTML to Markdown',
        button: 'Convert',
        form: [{ name: 'html', label: 'HTML', type: 'textarea', value: selection, placeholder: '<h1>Title</h1>' }],
        submit({ html }) {
          const text = tidy(inside(new DOMParser().parseFromString(html, 'text/html').body)).replaceAll(CODE, '\n').replaceAll(BREAK, '  \n')
          if (!text) throw new Error('This HTML has nothing to show')
          // As text: showing it as Markdown would load its pictures, and with them any that track people.
          return { title: 'Result', detail: '~~~~~~~~md\n' + text + '\n~~~~~~~~', copy: text }
        },
      }),
    },
  ],
}

export const demo = 'html to markdown'
const makes = (name, html, copies) => ({ name, item: 0, submit: { html }, then: { enter: true, copies } })
export const tests = /* @__PURE__ */ (() => [
  makes('text', '<h2>A  <i>big</i>\ntitle</h2>\n<p>Some <b>bold </b>text,<br>a <a href="/x_(y)">link</a> &amp; <code>a*b</code>.</p><p>2 * 3 [x]</p><hr>', '## A _big_ title\n\nSome **bold** text,  \na [link](/x_%28y%29) & `a*b`.\n\n2 \\* 3 \\[x\\]\n\n---'),
  makes('lists', '<ul><li>One<ul><li>Two</li></ul></li><li><p>Three</p><p>More</p></li></ul><ol start="3"><li>x</li><li>y</li></ol>', '- One\n  - Two\n- Three\n\n  More\n\n3. x\n4. y'),
  makes('code and quote', '<pre><code class="language-js">if (a &lt; b) {\n  c()\n\n\n}\n</code></pre><blockquote><p>a</p><p>b</p></blockquote>', '```js\nif (a < b) {\n  c()\n\n\n}\n```\n\n> a\n>\n> b'),
  makes('code and breaks in a list', '<ul><li>a<br>b<pre>x\n\ny</pre></li></ul>', '- a  \n  b\n\n  ```\n  x\n  \n  y\n  ```'),
  makes('table and image', '<table><tr><th>A</th><th>B</th></tr><tr><td>1|2</td></tr></table><div><img src="a.png" alt="Logo"></div><script>x()</script>', '| A | B |\n| --- | --- |\n| 1\\|2 |  |\n\n![Logo](a.png)'),
  makes('looks like Markdown', '<p># 1 is - best</p><p>- b</p><p>1986. A year</p>', '\\# 1 is - best\n\n\\- b\n\n1986\\. A year'),
  makes('link around blocks', '<a href="/x"><h3>Title</h3><p>More</p></a><p>end</p>', '[Title More](/x)\n\nend'),
  makes('backticks in code', '<pre>```\na\n```</pre>', '````\n```\na\n```\n````'),
  { item: 0, submit: { html: '<br><script>x</script>' }, fails: 'nothing to show' },
  { selection: '<b>a</b>', item: 0, submit: {}, shows: '**a**' },
  {
    item: 0,
    submit: { html: '<h1>Banana bread</h1><p>Ready in <strong>one hour</strong>, from <a href="https://example.com/recipes">our recipes</a>.</p><h2>Ingredients</h2><ul><li>3 ripe bananas</li><li>250 g flour</li><li>100 g butter</li></ul><table><tr><th>Step</th><th>Time</th></tr><tr><td>Mix</td><td>10 min</td></tr><tr><td>Bake</td><td>50 min</td></tr></table>' },
    then: { enter: true, preview: true, copies: '# Banana bread\n\nReady in **one hour**, from [our recipes](https://example.com/recipes).\n\n## Ingredients\n\n- 3 ripe bananas\n- 250 g flour\n- 100 g butter\n\n| Step | Time |\n| --- | --- |\n| Mix | 10 min |\n| Bake | 50 min |' },
  },
])()
