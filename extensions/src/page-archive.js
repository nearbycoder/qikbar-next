const web = 'https://web.archive.org/'

export default {
  id: 'page-archive',
  title: 'Wayback Machine',
  about: 'See older versions of the page in the Internet Archive, or save it there.',
  icon: 'archive',
  tags: ['Page'],
  items: [
    {
      title: 'Wayback Machine',
      keywords: ['archive', 'old version', 'history', 'snapshot', 'internet archive', 'save page', 'cache'],
      run() {
        const url = location.href.split('#')[0]
        return {
          title: 'Wayback Machine',
          list: [
            { title: 'Newest Snapshot', icon: 'clock', href: `${web}web/2/${url}` },
            { title: 'Calendar of All Snapshots', icon: 'calendar', href: `${web}web/*/${url}` },
            { title: 'Oldest Snapshot', icon: 'history', href: `${web}web/0/${url}` },
            { title: 'Everything Saved from This Site', icon: 'globe', href: `${web}web/*/${location.host}/*` },
            { title: 'Save This Page Now', subtitle: 'Makes a public copy', icon: 'save', href: `${web}save/${url}` },
          ],
        }
      },
    },
  ],
}

export const demo = 'wayback machine'
export const tests = [
  { url: 'https://site.example/a?b=1#c', item: 0, rows: 5, then: { pick: 'Newest', opens: 'https://web.archive.org/web/2/https://site.example/a?b=1' } },
  { item: 0, pick: 'Calendar', opens: 'https://web.archive.org/web/*/https://site.example/page' },
  { item: 0, pick: 'Oldest', opens: 'https://web.archive.org/web/0/https://site.example/page' },
  { item: 0, pick: 'Everything', opens: 'https://web.archive.org/web/*/site.example/*' },
  { item: 0, pick: 'Save This Page Now', opens: 'https://web.archive.org/save/https://site.example/page' },
  { url: 'https://news.example/moon-landing', item: 0, rows: 5, first: 'Newest Snapshot', preview: true },
]
