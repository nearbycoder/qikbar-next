/** Parameters that only track people: campaigns, ad clicks and newsletters. */
const TRACKING = /^(utm_\w+|(fb|g|d|tt|tw|ys?)clid|msclkid|[gw]braid|gclsrc|gad_(source|campaignid)|li_fat_id|epik|igsh(id)?|_gl|_ga|_kx|__hs\w+|mc_[ce]id|mkt_tok|_hs(enc|mi)|hsa_\w+|vero_id|srsltid|_branch_match_id|ref_(src|url))$/i

function clean(href) {
  const url = new URL(href)
  const gone = [...new Set(url.searchParams.keys())].filter((k) => TRACKING.test(k))
  // Text, not searchParams.delete: that would also rewrite the parameters that stay.
  url.search = url.search.slice(1).split('&').filter((p) => !TRACKING.test(p.split('=')[0])).join('&')
  url.hash = url.hash.replace(/:~:text=.*/, '')
  return { url: gone[0] ? url.href : href, gone }
}
const removed = (gone) => (gone[0] ? `Removed ${gone.join(', ')}` : 'It had no tracking')

export default {
  id: 'page-clean-url',
  title: 'Clean Link',
  about: 'Remove tracking parameters such as utm_source and fbclid from a link.',
  icon: 'shield',
  tags: ['Page'],
  items: [
    {
      title: 'Copy Clean Link',
      keywords: ['tracking', 'utm', 'fbclid', 'gclid', 'privacy', 'url', 'share'],
      run() {
        const { url, gone } = clean(location.href)
        return { copy: url, toast: `Link copied. ${removed(gone)}` }
      },
    },
    {
      title: 'Clean Address Bar',
      keywords: ['tracking', 'utm', 'url'],
      quiet: true,
      run() {
        const { url, gone } = clean(location.href)
        history.replaceState(history.state, '', url)
        return { toast: removed(gone) }
      },
    },
  ],
  sources: [
    {
      match: /^https?:\/\/\S+[?&](utm_|\w*clk?id=|mc_[ce]id=|igsh|_hsenc=|mkt_tok=|srsltid=)\S+$/i,
      top: true,
      search(query) {
        if (!URL.canParse(query)) return []
        const { url, gone } = clean(query)
        return gone[0] ? [{ id: 'clean', title: url.slice(0, 200), subtitle: removed(gone), icon: 'shield', copy: url }] : []
      },
    },
  ],
}

export const demo = 'copy clean link'
export const tests = [
  { url: 'https://site.example/a?utm_source=x&id=5%20b&utm_medium=mail&fbclid=1#top', item: 0, copies: 'https://site.example/a?id=5%20b#top', shows: 'Removed utm_source, utm_medium, fbclid' },
  { url: 'https://site.example/a?ref=home', item: 0, copies: 'https://site.example/a?ref=home', shows: 'had no tracking' },
  { url: 'https://site.example/a?gclid=1', item: 1, shows: 'Removed gclid', check: ({ window }) => window.location.href === 'https://site.example/a' },
  { url: 'https://site.example/a?q=1', item: 1, shows: 'had no tracking' },
  { query: 'https://shop.example/p?color=red&utm_campaign=may&mc_eid=9', rows: 1, first: 'https://shop.example/p?color=red', shows: 'utm_campaign, mc_eid', then: { pick: 0, copies: 'https://shop.example/p?color=red' } },
  { query: 'https://shop.example/p?color=red', rows: 0 },
]
