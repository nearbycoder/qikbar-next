/** The part of the page that holds the content. */
const main = () => document.querySelector('main, [role=main]') ?? (document.querySelectorAll('article').length === 1 ? document.querySelector('article') : document.body)

export default {
  id: 'page-copy-text',
  title: 'Copy Page Text',
  about: 'Copy the main text of this page, without styles or pictures.',
  icon: 'copy',
  tags: ['Page'],
  items: [
    {
      title: 'Copy All Text on This Page',
      keywords: ['plain text', 'article', 'content', 'extract', 'select all'],
      run() {
        const text = main().innerText.replace(/[^\S\n]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
        if (!text) throw new Error('This page has no text to copy')
        return { copy: text, toast: `Copied ${text.split(/\s+/).length.toLocaleString()} words` }
      },
    },
  ],
}

export const demo = 'copy all text'

const says = (selector, text) => ({ document }) => void Object.defineProperty(document.querySelector(selector), 'innerText', { value: text })
export const tests = [
  { html: '<nav>Menu</nav><main></main>', before: /* @__PURE__ */ says('main', '\nTitle\n \n\n\nOne two.  \nThree\n'), item: 0, copies: 'Title\n\nOne two.\nThree', shows: 'Copied 4 words' },
  { html: '<nav>Menu</nav><article></article>', before: /* @__PURE__ */ says('article', 'Story'), item: 0, copies: 'Story' },
  { html: '<article>1</article><article>2</article>', before: /* @__PURE__ */ says('body', 'Both'), item: 0, copies: 'Both' },
  { item: 0, fails: 'no text to copy' },
  {
    html: '<main></main>', item: 0, preview: true,
    before: /* @__PURE__ */ says('main', 'Tomato soup\n\nServes four, ready in 30 minutes.\n\nFry an onion in butter until soft.\nAdd a kilo of tomatoes and a liter of stock.\nSimmer for 20 minutes, then blend.'),
    copies: /^Tomato soup\n\nServes four/,
  },
]
