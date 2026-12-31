const escape = (text) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt()};`)

function formats(text) {
  const url = location.href
  const title = document.title.trim() || location.host
  return {
    Markdown: `${text.replace(/^/gm, '> ').replace(/^> $/gm, '>')}\n>\n> — [${title.replace(/[[\]\\]/g, '\\$&')}](${url.replace(/\(/g, '%28').replace(/\)/g, '%29')})`,
    'Plain text': `“${text}”\n— ${title}, ${url}`,
    HTML: `<blockquote cite="${escape(url)}">\n${text.split(/\n\s*\n/).map((p) => `  <p>${escape(p).replace(/\n/g, '<br>')}</p>\n`).join('')}</blockquote>\n<p>— <a href="${escape(url)}">${escape(title)}</a></p>`,
  }
}

export default {
  id: 'page-quote',
  title: 'Quote Selection',
  about: 'Copy the selected text as a quotation with a link to this page.',
  icon: 'quote',
  tags: ['Page'],
  items: [
    {
      title: 'Quote Selected Text',
      keywords: ['citation', 'blockquote', 'markdown', 'source', 'cite', 'copy with link'],
      run({ selection }) {
        const text = selection.trim()
        if (!text) return { toast: 'Select some text on the page, then run this again' }
        return { title: 'Quote', empty: 'No such format', split: true, list: Object.entries(formats(text)).map(([title, copy]) => ({ title: `Copy as ${title}`, icon: 'quote', detail: '```\n' + copy + '\n```', copy })) }
      },
    },
  ],
}

export const demo = 'quote selected text'

const before = ({ document }) => void (document.title = 'A [good] page')
export const tests = [
  { before, url: 'https://site.example/a_(b)', selection: ' One\n\nTwo & three ', item: 0, rows: 3, shows: '> One', then: { pick: 0, copies: '> One\n>\n> Two & three\n>\n> — [A \\[good\\] page](https://site.example/a_%28b%29)' } },
  { before, selection: 'One', item: 0, pick: 'Plain', copies: '“One”\n— A [good] page, https://site.example/page' },
  { before, selection: 'One\nline\n\n<b>', item: 0, pick: 'HTML', copies: '<blockquote cite="https://site.example/page">\n  <p>One<br>line</p>\n  <p>&#60;b&#62;</p>\n</blockquote>\n<p>— <a href="https://site.example/page">A [good] page</a></p>' },
  { item: 0, shows: 'Select some text', closed: true },
  { before: ({ document }) => void (document.title = 'How Bees Sleep'), url: 'https://site.example/bees', selection: 'Bees sleep five to eight hours a day. Foragers rest mostly at night.', item: 0, pick: 'Markdown', copies: '> Bees sleep five to eight hours a day. Foragers rest mostly at night.\n>\n> — [How Bees Sleep](https://site.example/bees)', preview: true },
]
