/** U is the address, T the title and B both, all encoded. */
const PLACES = `Email|mailto:?subject=T&body=U
WhatsApp|https://wa.me/?text=B
X (Twitter)|https://x.com/intent/post?text=T&url=U
Bluesky|https://bsky.app/intent/compose?text=B
Threads|https://www.threads.com/intent/post?text=B
LinkedIn|https://www.linkedin.com/sharing/share-offsite/?url=U
Facebook|https://www.facebook.com/sharer/sharer.php?u=U
Reddit|https://www.reddit.com/submit?url=U&title=T
Telegram|https://t.me/share/url?url=U&text=T
Hacker News|https://news.ycombinator.com/submitlink?u=U&t=T
Pinterest|https://www.pinterest.com/pin/create/button/?url=U&description=T`

function rows() {
  const url = document.querySelector('link[rel=canonical]')?.href || location.href
  const values = { U: url, T: document.title, B: `${document.title} ${url}`.trim() }
  return [
    ...(navigator.share ? [{ title: 'More Apps', icon: 'share', run: () => navigator.share({ title: document.title, url }).catch(() => {}) }] : []),
    ...PLACES.split('\n').map((line) => {
      const [title, link] = line.split('|')
      return { title, icon: 'share', href: link.replace(/(?<==)[UTB](?=&|$)/g, (k) => encodeURIComponent(values[k])) }
    }),
    { title: 'Copy Link', icon: 'link', copy: url },
  ]
}

export default {
  id: 'page-share',
  title: 'Share on Social Networks',
  about: 'Share the page by email, chat or a social network, without their trackers.',
  icon: 'share',
  tags: ['Page'],
  items: [
    {
      title: 'Share This Page On…',
      keywords: ['social', 'email', 'twitter', 'x', 'facebook', 'linkedin', 'whatsapp', 'reddit', 'bluesky', 'telegram', 'post'],
      run: () => ({ title: 'Share', placeholder: 'Find a place to share', list: rows() }),
    },
  ],
}

export const demo = 'share this page on'

const before = ({ document }) => void (document.title = 'Bees & U')
export const tests = [
  { before: ({ document }) => void (document.title = 'Pancakes'), url: 'https://site.example/pancakes', item: 0, preview: true, rows: 12, first: 'Email' },
  { before, url: 'https://site.example/a?b=1', item: 0, rows: 12, then: { pick: 'Email', opens: 'mailto:?subject=Bees%20%26%20U&body=https%3A%2F%2Fsite.example%2Fa%3Fb%3D1' } },
  { before, item: 0, pick: 'X (Twitter)', opens: 'https://x.com/intent/post?text=Bees%20%26%20U&url=https%3A%2F%2Fsite.example%2Fpage' },
  { before, item: 0, pick: 'WhatsApp', opens: 'https://wa.me/?text=Bees%20%26%20U%20https%3A%2F%2Fsite.example%2Fpage' },
  { html: '<link rel="canonical" href="https://site.example/real">', item: 0, pick: 'Copy Link', copies: 'https://site.example/real' },
  { before: ({ window }) => void (window.navigator.share = async (d) => (window.document.title = d.url)), item: 0, pick: 'More Apps', check: ({ document }) => document.title === 'https://site.example/page' },
]
