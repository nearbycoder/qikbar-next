export default {
  id: 'page-link',
  title: 'Page Link',
  about: 'Copy or share a link to the page you are on.',
  icon: 'link',
  tags: ['Page'],
  items: [
    { title: 'Copy Page Link', keywords: ['url', 'address', 'share'], run: () => ({ copy: location.href, toast: 'Link copied' }) },
    {
      title: 'Copy Page Link as Markdown',
      keywords: ['url', 'md'],
      quiet: true,
      run: () => ({ copy: `[${document.title.replace(/[[\]\\]/g, '\\$&')}](${location.href.replace(/[()]/g, (c) => (c === '(' ? '%28' : '%29'))})`, toast: 'Markdown link copied' }),
    },
    {
      title: 'Share Page',
      icon: 'share',
      keywords: ['send', 'link'],
      quiet: true,
      async run() {
        if (!navigator.share) return { copy: location.href, toast: 'Sharing is not available here, so the link was copied' }
        // Closing the share sheet rejects with AbortError.
        await navigator.share({ title: document.title, url: location.href }).catch(() => {})
      },
    },
  ],
}

export const demo = 'copy page link'

const title = (t) => ({ document }) => void (document.title = t)
export const tests = [
  { url: 'https://site.example/recipes/pancakes?serves=4#method', item: 'Copy Page Link', copies: 'https://site.example/recipes/pancakes?serves=4#method', shows: 'Link copied' },
  { url: 'https://site.example/a_(b)', before: title('Array[0]'), item: 'Markdown', copies: '[Array\\[0\\]](https://site.example/a_%28b%29)' },
  { item: 'Share', copies: 'https://site.example/page', shows: 'not available' },
  {
    before({ window }) {
      window.navigator.share = async (data) => void (window.navigator.shared = data)
    },
    item: 'Share',
    check: ({ window }) => window.navigator.shared.url === 'https://site.example/page',
  },
]
