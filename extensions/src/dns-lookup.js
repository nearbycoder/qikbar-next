const TYPES = { 1: 'A', 2: 'NS', 5: 'CNAME', 6: 'SOA', 12: 'PTR', 15: 'MX', 16: 'TXT', 28: 'AAAA', 33: 'SRV', 43: 'DS', 48: 'DNSKEY', 65: 'HTTPS', 257: 'CAA' }
const COMMON = ['A', 'AAAA', 'CNAME', 'MX', 'NS', 'TXT', 'CAA']
const FAILURES = { 2: 'The name servers of this domain gave no valid answer', 3: 'This domain does not exist' }

export default {
  id: 'dns-lookup',
  title: 'DNS Lookup',
  about: 'See the DNS records of a domain, asked from Google Public DNS.',
  icon: 'server',
  tags: ['Live'],
  items: [
    {
      title: 'Look Up DNS Records',
      keywords: ['dig', 'nslookup', 'domain', 'mx', 'txt', 'cname', 'nameserver', 'ip'],
      args: [
        { name: 'domain', placeholder: 'Domain, such as example.com' },
        { name: 'type', options: ['Common records', ...Object.values(TYPES)], optional: true },
      ],
      run({ args }) {
        const url = args.domain.trim().replace(/^(?!\w+:\/\/)/, 'https://')
        const host = URL.canParse(url) && new URL(url).hostname
        if (!host || !host.includes('.')) throw new Error('Enter a domain, such as example.com')
        // An address is looked up backwards to find its name.
        const name = /^[\d.]+$/.test(host) ? host.split('.').reverse().join('.') + '.in-addr.arpa' : host
        const types = name !== host ? ['PTR'] : args.type === 'Common records' ? COMMON : [args.type]
        return {
          title: `DNS of ${host}`,
          placeholder: 'Filter records',
          empty: 'No records of this type',
          filter: true,
          async list(_, { signal }) {
            const answers = await Promise.all(
              types.map(async (type) => {
                const res = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${type}`, { signal })
                if (!res.ok) throw new Error('Google Public DNS is not answering. Try again in a minute.')
                const { Status, Answer = [] } = await res.json()
                if (Status) throw new Error(FAILURES[Status] ?? `The lookup failed with DNS code ${Status}`)
                return Answer
              }),
            )
            // Every type repeats the CNAME records on the way.
            const records = new Map(answers.flat().map((r) => [r.type + r.name + r.data, r]))
            return [...records].map(([id, r]) => ({
              id,
              section: TYPES[r.type] ?? `Type ${r.type}`,
              title: r.data.slice(0, 280),
              subtitle: r.name.replace(/\.$/, '') === name ? '' : r.name,
              icon: 'server',
              hint: `TTL ${r.TTL} s`,
              copy: r.data,
            }))
          },
        }
      },
    },
  ],
}

export const demo = 'dns records'
export const live = 'https://dns.google/resolve?name=example.com&type=MX'

const D = 'https://dns.google/resolve?name='
const none = { Status: 0 }
const cname = { name: 'www.shop.example.', type: 5, TTL: 60, data: 'cdn.example.' }
const mock = {
  [D + 'shop.example&type=MX']: { Status: 0, Answer: [{ name: 'shop.example.', type: 15, TTL: 300, data: '10 mail.shop.example.' }] },
  [D + 'shop.example&type=TXT']: { Status: 0, Answer: [{ name: 'shop.example.', type: 16, TTL: 300, data: 'v=spf1 ~all' }] },
  [D + 'shop.example']: none,
  [D + 'www.shop.example&type=AAAA']: { Status: 0, Answer: [cname] },
  [D + 'www.shop.example&type=A']: { Status: 0, Answer: [cname, { name: 'cdn.example.', type: 1, TTL: 5, data: '192.0.2.7' }] },
  [D + 'www.shop.example']: none,
  [D + '8.8.8.8.in-addr.arpa&type=PTR']: { Status: 0, Answer: [{ name: '8.8.8.8.in-addr.arpa.', type: 12, TTL: 9, data: 'dns.google.' }] },
  [D + 'nope.example']: { Status: 3 },
}
const bakery = Object.fromEntries(
  Object.entries({ AAAA: [28, '2001:db8::2c'], A: [1, '192.0.2.44'], MX: [15, '10 mx1.mail.example.'], NS: [2, 'ns1.dns.example.', 'ns2.dns.example.'], TXT: [16, 'v=spf1 include:mail.example -all'], CNAME: [5], CAA: [257] }).map(([name, [type, ...all]]) => [
    `${D}bakery.example&type=${name}`,
    { Status: 0, Answer: all.map((data) => ({ name: 'bakery.example.', type, TTL: 3600, data })) },
  ]),
)
export const tests = [
  { mock: bakery, item: 0, args: { domain: 'bakery.example' }, preview: true, rows: 6, first: '192.0.2.44', shows: ['2001:db8::2c', '10 mx1.mail.example.', 'v=spf1'] },
  { mock, item: 0, args: { domain: 'https://shop.example/cart?x=1' }, rows: 2, shows: ['DNS of shop.example', 'MX', '300 s'], then: [{ type: 'spf', rows: 1 }, { pick: 0, copies: 'v=spf1 ~all' }] },
  { mock, item: 0, args: { domain: 'www.shop.example' }, rows: 2, shows: ['CNAME', 'cdn.example.', '192.0.2.7'] },
  { mock, item: 0, args: { domain: 'shop.example', type: 'SOA' }, rows: 0, shows: 'No records of this type' },
  { mock, item: 0, args: { domain: '8.8.8.8' }, first: 'dns.google.', shows: 'PTR' },
  { mock, item: 0, args: { domain: 'nope.example' }, fails: 'does not exist' },
  { item: 0, args: { domain: 'hello world' }, fails: 'such as example.com' },
  { mock: { 'https:': 500 }, item: 0, args: { domain: 'a.example' }, fails: 'Google Public DNS is not answering' },
]
