const decode = (text) => {
  try {
    return decodeURIComponent(text)
  } catch {
    return text
  }
}

function parts(text) {
  // "example.com/a" is what people copy from an address bar.
  const href = /^[a-z][a-z\d+.-]*:(?!\d+([/?#]|$))/i.test(text) ? text : 'https://' + text
  if (!URL.canParse(href)) return []
  const url = new URL(href)
  const port = url.port || { 'http:': '80 (default)', 'https:': '443 (default)', 'ws:': '80 (default)', 'wss:': '443 (default)', 'ftp:': '21 (default)' }[url.protocol]
  const rows = [
    ['Scheme', url.protocol.slice(0, -1)],
    ['User', decode(url.username)],
    ['Password', decode(url.password)],
    ['Host', url.hostname],
    ['Port', port, parseInt(port)],
    ['Origin', url.origin === 'null' ? '' : url.origin],
    ['Path', decode(url.pathname)],
    ...[...url.searchParams].map(([k, v]) => [`?${k}`, v || '(empty)', v]),
    ['Fragment', decode(url.hash.slice(1))],
    ['Without query', url.search || url.hash ? url.href.split(/[?#]/)[0] : ''],
  ]
  return rows.filter((r) => r[1]).map(([hint, title, copy = title], i) => ({ id: `${i}`, title: title.slice(0, 250), hint, icon: hint[0] === '?' ? 'tag' : 'link', copy: `${copy}` }))
}

export default {
  id: 'url-parser',
  title: 'URL Parser',
  about: 'Take a link apart: host, port, path, each parameter and fragment, decoded.',
  icon: 'link',
  tags: ['Developer'],
  items: [
    {
      title: 'Parse URL',
      keywords: ['link', 'split', 'host', 'domain', 'port', 'parameters', 'inspect'],
      run: ({ selection }) => ({
        title: 'Parse URL',
        placeholder: 'Paste a link. Empty: this page',
        empty: 'This is not a complete link',
        wait: 0,
        list: (query) => parts((query || selection || location.href).trim()),
      }),
    },
  ],
}

export const demo = 'parse url'
export const tests = [
  { item: 0, shows: ['site.example', '/page', '443 (default)'], rows: 5 },
  {
    item: 0,
    type: 'https://ann:p%40ss@shop.example.com:8443/a%20b/c?q=x%26y&e=#top',
    rows: 11,
    shows: ['ann', 'p@ss', 'shop.example.com', '8443', '/a b/c', 'x&y', '?q', '(empty)', 'top', 'https://shop.example.com:8443'],
    then: { pick: 'x&y', copies: 'x&y' },
  },
  { item: 0, type: 'localhost:3000/x', shows: ['3000', '/x'], then: { pick: '3000', copies: '3000' } },
  { item: 0, type: 'example.com', pick: '443', copies: '443' },
  // Decoded once, not twice.
  { item: 0, type: 'https://x.example/?a=100%2525', shows: '100%25', then: { pick: '100%25', copies: '100%25' } },
  { item: 0, type: 'localhost:3000?x=1', shows: ['localhost', '3000', '?x'] },
  { item: 0, type: 'mailto:a@b.example', rows: 2, shows: 'a@b.example' },
  { item: 0, type: 'https://', rows: 0, shows: 'not a complete link' },
  { item: 0, type: 'https://shop.example.com/shoes?color=blue&size=42&sort=price#reviews', preview: true, shows: ['https://shop.example.com', '/shoes', 'blue', '?color', '42', 'reviews'] },
]
