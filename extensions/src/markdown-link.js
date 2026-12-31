/** A readable name from the end of the address, for links without a text. */
function name({ hostname, pathname, protocol }) {
  if (protocol === 'mailto:') return pathname
  const last = pathname.split('/').filter(Boolean).at(-1)
  let words = last ?? ''
  try {
    words = decodeURIComponent(words)
  } catch {}
  words = words.replace(/\.\w{2,5}$/, '').replace(/[-_+]+/g, ' ').trim()
  return /\p{L}{3}/u.test(words) ? words[0].toUpperCase() + words.slice(1) : hostname.replace(/^www\./, '')
}

const html = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt()};`)

const FORMATS = {
  Markdown: (url, text) => `[${text.replace(/[[\]\\]/g, '\\$&')}](${url})`,
  HTML: (url, text) => `<a href="${html(url)}">${html(text)}</a>`,
  'Markdown image': (url, text) => `![${text.replace(/[[\]\\]/g, '\\$&')}](${url})`,
  Slack: (url, text) => `<${url}|${text.replace(/[<>|]/g, ' ')}>`,
  reStructuredText: (url, text) => `\`${text.replace(/[`<>]/g, ' ')} <${url}>\`__`,
  BBCode: (url, text) => `[url=${url}]${text}[/url]`,
}

export default {
  id: 'markdown-link',
  title: 'Link Formatter',
  about: 'Turn an address into a link for Markdown, HTML, Slack, docs and forums.',
  icon: 'link',
  tags: ['Text'],
  items: [
    {
      title: 'Make a Markdown Link',
      keywords: ['url', 'hyperlink', 'anchor', 'html', 'slack', 'bbcode', 'rst'],
      args: [
        { name: 'url', placeholder: 'https://…' },
        { name: 'text', placeholder: 'Link text', optional: true },
      ],
      run({ args, selection }) {
        const typed = args.url.trim()
        const url = /^[a-z][a-z\d+.-]*:(?!\d)/i.test(typed) ? typed : 'https://' + typed
        if (!URL.canParse(url) || !/^\S+\.\S+$|^mailto:|localhost/.test(url)) throw new Error('Enter an address such as https://example.com/page')
        // Brackets in an address would end the link early.
        const { href } = new URL(url)
        const safe = href.replace(/[()[\]|]/g, (c) => '%' + c.charCodeAt().toString(16).toUpperCase())
        const text = args.text.trim() || selection.replace(/\s+/g, ' ').trim() || name(new URL(url))
        return {
          title: 'Link',
          placeholder: 'Choose a format',
          list: Object.entries(FORMATS).map(([hint, make]) => {
            const copy = make(safe, text)
            return { id: hint, title: copy.slice(0, 280), hint, icon: 'link', keywords: [hint], copy }
          }),
        }
      },
    },
  ],
}

export const demo = 'markdown link'
const page = 'https://a.example/docs/getting-started_(new).html?a=1&b=2'
export const tests = /* @__PURE__ */ (() => [
  {
    item: 0,
    args: { url: page, text: 'Read [this] & more' },
    rows: 6,
    shows: ['<a href="https://a.example/docs/getting-started_%28new%29.html?a=1&#38;b=2">Read [this] &#38; more</a>', '|Read [this] & more>'],
    then: { pick: 0, copies: '[Read \\[this\\] & more](https://a.example/docs/getting-started_%28new%29.html?a=1&b=2)' },
  },
  { name: 'text from the address', item: 0, args: { url: 'a.example/blog/hello-big-world.html' }, first: '[Hello big world](https://a.example/blog/hello-big-world.html)' },
  { name: 'mail address', item: 0, args: { url: 'mailto:ana@site.example' }, first: '[ana@site.example](mailto:ana@site.example)' },
  { name: 'text from the host', item: 0, args: { url: 'www.a.example/42' }, first: '[a.example](https://www.a.example/42)' },
  { selection: 'picked', item: 0, args: { url: 'https://a.example' }, first: '[picked](https://a.example/)', then: { type: 'bbcode', rows: 1, first: '[url=https://a.example/]picked[/url]' } },
  { item: 0, args: { url: 'not a link' }, fails: 'Enter an address such as' },
  { item: 0, args: { url: 'https://developer.mozilla.org/', text: 'MDN Web Docs' }, rows: 6, then: { pick: 0, copies: '[MDN Web Docs](https://developer.mozilla.org/)', preview: true } },
])()
