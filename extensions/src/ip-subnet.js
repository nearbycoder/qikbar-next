const QUERY = /^(\d{1,3}(?:\.\d{1,3}){3})\s*(?:\/\s*(\d{1,2})|[\s/]\s*(\d{1,3}(?:\.\d{1,3}){3}))$/
const read = (ip) => (ip.split('.').every((n) => n < 256) ? ip.split('.').reduce((sum, n) => sum * 256 + +n, 0) : NaN)
const write = (n) => [24, 16, 8, 0].map((bits) => Math.floor(n / 2 ** bits) % 256).join('.')

/** Address and prefix length, from 10.0.0.1/24 or from an address and a mask. */
function parse(text) {
  const [, ip, length, mask] = text.trim().match(QUERY) ?? []
  // Plain numbers, not shifts, because bit operators are signed in JavaScript.
  const bits = length ?? (mask && 32 - Math.log2(2 ** 32 - read(mask)))
  if (!ip || isNaN(read(ip)) || !(bits >= 0 && bits <= 32) || bits % 1) throw new Error('Enter an address with a prefix or mask, such as 192.168.1.0/24')
  return [read(ip), +bits]
}

function rows(text) {
  const [ip, bits] = parse(text)
  const size = 2 ** (32 - bits)
  const from = ip - (ip % size)
  const to = from + size - 1
  // A /31 is a link between two hosts and a /32 is one host, so neither loses addresses.
  const spare = bits > 30 ? 0 : 1
  const values = {
    Network: `${write(from)}/${bits}`,
    'Usable addresses': `${write(from + spare)} – ${write(to - spare)}`,
    'Number of hosts': (size - 2 * spare).toLocaleString(),
    ...(spare && { Broadcast: write(to) }),
    'Subnet mask': write(2 ** 32 - size),
    'Wildcard mask': write(size - 1),
    ...(bits < 32 && { 'Two halves': `${write(from)}/${bits + 1}, ${write(from + size / 2)}/${bits + 1}` }),
  }
  return Object.entries(values).map(([hint, title]) => ({ id: hint, title, hint, copy: title.replace(' – ', '-'), icon: 'server' }))
}

export default {
  id: 'ip-subnet',
  title: 'Subnet Calculator',
  about: 'Work out the range, mask and number of hosts of an IPv4 network.',
  icon: 'server',
  tags: ['Developer'],
  items: [
    {
      title: 'Subnet Calculator',
      keywords: ['cidr', 'ip', 'network', 'netmask', 'broadcast', 'ipv4', 'range'],
      run: () => ({
        title: 'Subnet Calculator',
        placeholder: '192.168.1.0/24 or 10.0.0.1 255.255.0.0',
        empty: 'Type an address with a prefix or a mask',
        list: (query) => (query.trim() ? rows(query) : []),
      }),
    },
  ],
  sources: [
    {
      title: 'Subnet',
      match: /^\d{1,3}(\.\d{1,3}){3}(\/\d{1,2}| 255(\.\d{1,3}){3})$/,
      top: true,
      search(query) {
        try {
          return rows(query)
        } catch {
          return []
        }
      },
    },
  ],
}

export const demo = '192.168.1.0/24'
export const tests = [
  { query: '192.168.1.130/25', rows: 7, first: '192.168.1.128/25', shows: ['192.168.1.129 – 192.168.1.254', '126', '192.168.1.255', '255.255.255.128', '0.0.0.127', '192.168.1.128/26, 192.168.1.192/26'], then: { pick: '192.168.1.129', copies: '192.168.1.129-192.168.1.254' } },
  { query: '10.20.30.40 255.255.0.0', first: '10.20.0.0/16', shows: '65,534' },
  { query: '0.0.0.0/0', shows: ['4,294,967,294', '255.255.255.255', '0.0.0.0/1, 128.0.0.0/1'] },
  { query: '10.0.0.5/31', shows: ['10.0.0.4 – 10.0.0.5', '10.0.0.4/31'], hides: 'Broadcast' },
  { query: '10.0.0.5/32', rows: 5, shows: ['255.255.255.255', '10.0.0.5 – 10.0.0.5'] },
  { query: '10.0.0.300/24', rows: 0 },
  { query: '1.2.3.4', rows: 0 },
  { query: '10.0.0.0 255.0.255.0', rows: 0 },
  { item: 0, rows: 0, shows: 'Type an address' },
  { item: 0, type: '10.0.0.0/33', fails: 'Enter an address with a prefix' },
]
