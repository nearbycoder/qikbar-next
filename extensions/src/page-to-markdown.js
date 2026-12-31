/** The part of the page that holds the content. */
const main = () => document.querySelector('main, [role=main]') ?? (document.querySelectorAll('article').length === 1 ? document.querySelector('article') : document.body)

const SKIP = 'script, style, noscript, template, svg, nav, button, form, iframe, dialog, [hidden], [aria-hidden=true]'
const BLOCK = /^(p|div|section|article|main|figure|figcaption|header|footer|aside|address|dl|dt|dd|details|summary)$/

/** Put marks around a text, but outside of them the spaces at its ends. */
const wrap = (text, mark) => text.replace(/^(\s*)([^]*?\S)(\s*)$/, `$1${mark}$2${mark}$3`)
const line = (text) => text.replace(/\s+/g, ' ').trim()

const walk = (el) => [...el.childNodes].map(convert).join('')

function convert(el) {
  if (el.nodeType === 3) return el.data.replace(/\s+/g, ' ').replace(/[\\`*[\]]|\b_|_\b|<(?=[a-z/!])/gi, '\\$&')
  if (el.nodeType !== 1 || el.matches(SKIP)) return ''
  const tag = el.localName
  if (tag === 'br') return '  \n'
  if (tag === 'hr') return '\n\n---\n\n'
  if (tag === 'code' || tag === 'kbd') {
    // Code with a backtick in it needs two around it.
    const code = line(el.textContent)
    return code.includes('`') ? `\`\` ${code} \`\`` : code && `\`${code}\``
  }
  if (tag === 'img') return el.alt && /^http/.test(el.src) ? `![${line(el.alt)}](${el.src})` : ''
  if (tag === 'pre') {
    const [, language = ''] = (el.className + ' ' + el.firstElementChild?.className).match(/lang(?:uage)?-([\w-]+)/) ?? []
    // Until the end, line breaks in code are \0 and indents are \x01, so that nothing tidies them.
    return `\n\n${`\`\`\`${language}\n${el.textContent.replace(/\n$/, '')}\n\`\`\``.replace(/\n/g, '\0')}\n\n`
  }
  if (tag === 'table') {
    const rows = [...el.rows].map((row) => `| ${[...row.cells].map((c) => line(walk(c)).replace(/\|/g, '\\|')).join(' | ')} |`)
    return rows[0] ? `\n\n${[rows[0], '|' + ' --- |'.repeat(el.rows[0].cells.length), ...rows.slice(1)].join('\n')}\n\n` : ''
  }
  const inner = walk(el)
  if (/^h\d$/.test(tag)) return `\n\n${'#'.repeat(tag[1])} ${line(inner)}\n\n`
  if (BLOCK.test(tag)) return `\n\n${inner}\n\n`
  if (tag === 'blockquote') return `\n\n> ${tidy(inner).replace(/[\n\0]/g, '$&> ')}\n\n`
  if (tag === 'ul' || tag === 'ol') return `\n\n${inner}\n\n`
  if (tag === 'li') {
    const list = el.parentElement
    const mark = list.localName === 'ol' ? `${(list.start || 1) + [...list.children].indexOf(el)}. ` : '- '
    // A list inside a list follows its item directly.
    return `\n${mark}${tidy(inner).replace(/\n\n(?=(-|\d+\.) )/g, '\n').replace(/[\n\0](?=[^\n\0])/g, '$&' + '\u0001'.repeat(mark.length))}`
  }
  if (tag === 'a' && /^(http|mailto)/.test(el.href) && inner.trim()) return `[${line(inner)}](${el.href})`
  return /^(strong|b)$/.test(tag) ? wrap(inner, '**') : /^(em|i)$/.test(tag) ? wrap(inner, '*') : /^(del|s)$/.test(tag) ? wrap(inner, '~~') : inner
}

const tidy = (text) => text.replace(/\n +(?=\n)/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/(\n\n) +/g, '$1').trim()

export default {
  id: 'page-to-markdown',
  title: 'Page to Markdown',
  about: 'Turn the content of this page into Markdown for notes, issues or an AI chat.',
  icon: 'code',
  tags: ['Page'],
  items: [
    {
      title: 'Copy Page as Markdown',
      keywords: ['md', 'convert', 'export', 'download', 'article', 'notes', 'obsidian', 'llm'],
      run() {
        const root = main()
        const title = root.querySelector('h1') ? '' : `# ${line(document.title)}\n\n`
        const text = tidy(walk(root)).replace(/\0/g, '\n').replace(/\x01/g, ' ')
        if (!text) throw new Error('This page has no text to convert')
        const copy = title + text
        return {
          title: 'Page as Markdown',
          detail: copy,
          actions: [
            {
              title: 'Download File',
              icon: 'download',
              run() {
                const href = URL.createObjectURL(new Blob([copy + '\n'], { type: 'text/markdown' }))
                Object.assign(document.createElement('a'), { href, download: `${line(document.title).replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 60) || 'page'}.md` }).click()
                setTimeout(() => URL.revokeObjectURL(href), 60000)
              },
            },
          ],
        }
      },
    },
  ],
}

export const demo = 'copy page as markdown'

const html = `<html><head><title>My page: 2</title></head><body><nav>Menu</nav><main>
<h1>The
  title</h1><p>Some <b>bold </b>and <em>soft</em> text with <a href="/docs">a <code>link</code></a>, snake_case, &lt;b>, <code>a&#96;b</code>, <a href="javascript:void 0">more</a> and 2*3.<br>Next line</p>
<ul><li>One<pre>x
  y</pre></li><li><p>Two</p><ol start="3"><li>Deep</li><li>Deeper</li></ol></li></ul>
<blockquote><p>Said</p><p>twice</p></blockquote><hr><script>no()</script>
<pre><code class="language-js">if (a) {


  b()
}
</code></pre>
<table><thead><tr><th>A</th><th>B|C</th></tr></thead><tbody><tr><td>1</td><td><s>2</s></td></tr></tbody></table>
<div><img src="/x.png" alt="An x"><img src="/y.png"></div></main></body></html>`
const markdown = `# The title

Some **bold** and *soft* text with [a \`link\`](https://site.example/docs), snake_case, \\<b>, \`\` a\`b \`\`, more and 2\\*3.${'  '}
Next line

- One

  \`\`\`
  x
    y
  \`\`\`
- Two
  3. Deep
  4. Deeper

> Said
>${' '}
> twice

---

\`\`\`js
if (a) {


  b()
}
\`\`\`

| A | B\\|C |
| --- | --- |
| 1 | ~~2~~ |

![An x](https://site.example/x.png)`
export const tests = [
  { html, item: 0, shows: '# The title', then: { enter: true, copies: markdown } },
  { html, item: 0, action: 'Download File', downloads: { name: 'My-page-2.md', text: (t) => t === markdown + '\n' } },
  { html: '<html><head><title>Note</title></head><body><p>Hi</p></body></html>', item: 0, shows: '# Note\n\nHi' },
  { html: '<main> </main>', item: 0, fails: 'no text to convert' },
  {
    html: '<html><head><title>Cold brew coffee</title></head><body><nav>Home</nav><main><h1>Cold brew coffee</h1><p>Smooth, sweet and <strong>ready in the morning</strong>. All it needs is time.</p><h2>What you need</h2><ul><li>100 g coarse coffee</li><li>1 liter of cold water</li></ul><h2>How to make it</h2><ol><li>Stir coffee and water in a jar.</li><li>Leave it in the fridge for 12 to 16 hours.</li><li>Pour it through a filter.</li></ol><blockquote>It keeps for a week.</blockquote></main></body></html>',
    item: 0, then: { enter: true, preview: true, copies: /^# Cold brew coffee\n\nSmooth.+\n2\. Leave it in the fridge/s },
  },
]
