const read = (text) => {
  const hex = text.replace(/[^\da-f]/gi, '').toLowerCase()
  return hex.length === 12 && /^[\da-f:. -]+$/i.test(text) ? hex.match(/../g) : undefined
}

function rows(pairs) {
  const hex = pairs.join('')
  const first = parseInt(pairs[0], 16)
  const local = first & 2
  // EUI-64: put fffe in the middle and flip the "local" bit.
  const id = [(first ^ 2).toString(16).padStart(2, '0'), pairs[1], pairs[2], 'ff', 'fe', ...pairs.slice(3)].join('')
  const kind =
    hex === 'ffffffffffff' ? 'Broadcast, everyone in the network' : first & 1 ? 'Multicast, a group of devices' : local ? 'Set by software: a virtual machine, or the random address of a phone' : `Set by the maker, whose number is ${pairs.slice(0, 3).join(':').toUpperCase()}`
  const values = {
    'Linux, macOS': pairs.join(':'),
    Windows: pairs.join('-').toUpperCase(),
    Cisco: hex.match(/.{4}/g).join('.'),
    'No separators': hex,
    ...(!(first & 1) && { 'IPv6 link-local': 'fe80::' + id.match(/.{4}/g).map((g) => parseInt(g, 16).toString(16)).join(':').replace(/^0:/, '') }),
  }
  return Object.entries(values).map(([hint, title], i) => ({ id: hint, title, hint, subtitle: i ? undefined : kind, copy: title, icon: 'cpu' }))
}

export default {
  id: 'mac-address',
  title: 'MAC Address Tool',
  about: 'Rewrite a MAC address in every format and see if it is random or from the maker.',
  icon: 'cpu',
  tags: ['Developer'],
  items: [
    {
      title: 'Format MAC Address',
      keywords: ['ethernet', 'wifi', 'hardware', 'oui', 'vendor', 'eui-64', 'cisco'],
      args: [{ name: 'address', placeholder: '00:1a:2b:3c:4d:5e' }],
      run({ args }) {
        const pairs = read(args.address)
        if (!pairs) throw new Error('Enter 12 hex digits, such as 00:1a:2b:3c:4d:5e')
        return { title: 'MAC Address', list: rows(pairs) }
      },
    },
  ],
  sources: [{ title: 'MAC Address', match: /^([\da-f]{2}([:-])([\da-f]{2}\2){4}[\da-f]{2}|([\da-f]{4}\.){2}[\da-f]{4})$/i, top: true, search: (query) => rows(read(query)) }],
}

export const demo = '00:1a:2b:3c:4d:5e'
export const tests = [
  { query: '00-1A-2B-3C-4D-5E', rows: 5, first: '00:1a:2b:3c:4d:5e', shows: ['001a.2b3c.4d5e', '001a2b3c4d5e', '00:1A:2B', 'fe80::21a:2bff:fe3c:4d5e'], then: { pick: '00-1A', copies: '00-1A-2B-3C-4D-5E' } },
  { query: '0200.0000.0001', first: '02:00:00:00:00:01', shows: ['Set by software', 'fe80::ff:fe00:1'] },
  { query: '01:00:5e:00:00:fb', rows: 4, shows: 'Multicast' },
  { query: 'ff:ff:ff:ff:ff:ff', shows: 'Broadcast' },
  { query: '00:1a:2b:3c:4d', rows: 0 },
  { query: '20-10-05-12-30-4', rows: 0 },
  { item: 0, args: { address: '001a2b3c4d5e' }, first: '00:1a:2b:3c:4d:5e' },
  { item: 0, args: { address: 'my router' }, fails: 'Enter 12 hex digits' },
]
