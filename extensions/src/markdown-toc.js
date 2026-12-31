/** Headings outside code blocks and front matter, with the anchors GitHub gives them. */
function headings(text) {
  const seen = new Map()
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/^---\n[^]*?\n---\n/, '')
    .replace(/^ {0,3}(```+|~~~+)[^]*?(?:^ {0,3}\1.*$|(?![^]))/gm, '')
    .replace(/^(?![ \t]*(?:[-*+>#|]|\d+\.))(?=.*\S)(.+)\n(=+|-{2,})[ \t]*$/gm, (_, title, line) => (line[0] === '=' ? '# ' : '## ') + title)
    .matchAll(/^ {0,3}(#{1,6})[ \t]+(.*\S)/gm)
    .toArray()
    .map(([, marks, title]) => {
      title = title.replace(/\s+#+\s*$/, '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      // Marks and tags go, but not inside code.
      const plain = title.replace(/(`+).*?\1|(\*\*?|~~)(\S|\S.*?\S)\2|(?<!\w)(__?)(\S|\S.*?\S)\4(?!\w)|<[^>]+>/g, (all, code, _, a, __, b) => (code ? all : (a ?? b ?? '')))
      const base = plain.toLowerCase().replace(/[^\p{L}\p{M}\p{Nd}\p{Nl}\p{Pc} -]/gu, '').replaceAll(' ', '-')
      let id = base
      for (let n; seen.has(id); id = `${base}-${n}`) seen.set(base, (n = seen.get(base) + 1))
      seen.set(id, 0)
      return { level: marks.length, title: plain.trim().replace(/[[\]]/g, '\\$&'), id }
    })
}

export default {
  id: 'markdown-toc',
  title: 'Markdown Contents',
  about: 'Make a table of contents with links from the headings of a Markdown file.',
  icon: 'list',
  tags: ['Text'],
  items: [
    {
      title: 'Make Markdown Contents',
      keywords: ['table of contents', 'toc', 'headings', 'readme', 'github', 'anchors', 'outline', 'index'],
      run: ({ selection }) => ({
        title: 'Table of Contents',
        button: 'Make Contents',
        form: [
          { name: 'text', label: 'Markdown', type: 'textarea', value: selection },
          { name: 'depth', label: 'Deepest heading', type: 'select', value: '3', options: ['1', '2', '3', '4', '5', '6'] },
          { name: 'top', label: 'Include level 1, the title', type: 'checkbox' },
        ],
        submit({ text, depth, top }) {
          const all = headings(text).filter((h) => h.level <= depth && (top || h.level > 1))
          if (!all.length) throw new Error('No headings found at these levels. They look like “## Install”.')
          const first = Math.min(...all.map((h) => h.level))
          return { title: 'Result', detail: all.map((h) => `${'  '.repeat(h.level - first)}- [${h.title}](#${h.id})`).join('\n') }
        },
      }),
    },
  ],
}

export const demo = 'markdown contents'
const text = '---\nname: x\n---\n# My App\n\n## Install & Run\n```sh\n# not a heading\n## nor this\n```\n### On **macOS** `v2.0`\n#### Deep\n## [Usage](https://a.example) ##\n### On **macOS** `v2.0`\nFAQ\n---\n- item\n---\n'
const makes = (name, values, copies) => ({ name, item: 0, submit: { text, ...values }, then: { enter: true, copies } })
export const tests = /* @__PURE__ */ (() => [
  makes('usual', {}, '- [Install & Run](#install--run)\n  - [On macOS `v2.0`](#on-macos-v20)\n- [Usage](#usage)\n  - [On macOS `v2.0`](#on-macos-v20-1)\n- [FAQ](#faq)'),
  makes('with title', { depth: '1', top: true }, '- [My App](#my-app)'),
  makes('underscores and other scripts', { text: '## snake_case_name\n## Über _uns_\n## 你好 World!' }, '- [snake_case_name](#snake_case_name)\n- [Über uns](#über-uns)\n- [你好 World!](#你好-world)'),
  makes('code and equal names', { text: '## `<Button>`\n## `__init__` x²\n## A-1\n## A\n## A\n## ![logo](x.png) B' }, '- [`<Button>`](#button)\n- [`__init__` x²](#__init__-x)\n- [A-1](#a-1)\n- [A](#a)\n- [A](#a-2)\n- [B](#-b)'),
  { item: 0, submit: { text: 'plain' }, fails: 'No headings found' },
  { selection: '## A', item: 0, submit: {}, shows: '- [A](#a)' },
  {
    item: 0,
    submit: { text: '# Paper Boat\n## Getting Started\n### Install\n### First Steps\n## Configuration\n### Themes\n### Shortcuts\n## Contributing\n## License' },
    shows: ['- [Getting Started](#getting-started)\n  - [Install](#install)', '- [License](#license)'],
    then: { enter: true, copies: /^- \[Getting Started\]/, preview: true },
  },
])()
