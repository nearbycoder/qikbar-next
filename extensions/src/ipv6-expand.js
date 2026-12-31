/** Eight numbers, or undefined. Understands :: and an IPv4 address at the end. */
function parse(text) {
  const plain = text.trim().replace(/^\[|\]$|%.*|\/\d+$/g, '').replace(/(?<=:)(\d+)\.(\d+)\.(\d+)\.(\d+)$/, (all, ...n) => (n.slice(0, 4).every((b) => b < 256) ? [n[0] * 256 + +n[1], n[2] * 256 + +n[3]].map((v) => v.toString(16)).join(':') : all))
  const halves = plain.split('::').map((h) => (h ? h.split(':') : []))
  const [head, tail] = halves
  const count = halves.flat().length
  if (halves.length > 2 || !halves.flat().every((g) => /^[\da-f]{1,4}$/i.test(g)) || (tail ? count > 7 : count !== 8)) return
  return [...head, ...Array(tail ? 8 - count : 0).fill('0'), ...(tail ?? [])].map((g) => parseInt(g, 16))
}

/** RFC 5952: no leading zeros, and :: for the first of the longest runs of two or more zeros. */
function short(groups) {
  const text = groups.map((g) => g.toString(16)).join(':')
  const [longest] = (text.match(/\b0(:0\b)+/g) ?? []).sort((a, b) => b.length - a.length)
  return longest ? text.replace(new RegExp(`(^|:)${longest}(:|$)`), '::') : text
}

const mapped = (s) => /^::ffff:[^:]+:[^:]+$/.test(s)
const KINDS = [
  [(g, s) => s === '::1', 'Loopback, this computer'],
  [(g, s) => s === '::', 'Unspecified, all addresses'],
  [(g) => g[0] >> 6 === 0x3fa, 'Link-local, only in this network'],
  [(g) => g[0] >> 9 === 0x7e, 'Unique local, private'],
  [(g) => g[0] >> 8 === 0xff, 'Multicast'],
  [(g, s) => mapped(s), 'IPv4 address written as IPv6'],
  [(g) => g[0] === 0x2001 && g[1] === 0xdb8, 'For documentation'],
  [(g) => g[0] === 0x3fff && g[1] < 4096, 'For documentation'],
  [(g) => g[0] === 0x2001 && !g[1], 'Teredo, an old tunnel over IPv4'],
  [(g) => g[0] === 0x2002, '6to4, an old tunnel over IPv4'],
  [(g) => g[0] === 0x64 && g[1] === 0xff9b, 'IPv4 address behind NAT64'],
  [(g) => g[0] >> 13 === 1, 'Global, reachable from the internet'],
]

function rows(groups) {
  const full = groups.map((g) => g.toString(16).padStart(4, '0')).join(':')
  const small = short(groups)
  const values = {
    Short: small,
    Full: full,
    'Reverse DNS': [...full.replaceAll(':', '')].reverse().join('.') + '.ip6.arpa',
    ...(mapped(small) && { IPv4: groups.slice(6).flatMap((g) => [g >> 8, g & 255]).join('.') }),
    'In a URL': `[${small}]`,
  }
  const kind = KINDS.find(([test]) => test(groups, small))?.[1]
  return Object.entries(values).map(([hint, title], i) => ({ id: hint, title, hint, subtitle: i ? undefined : kind, copy: title, icon: 'globe' }))
}

export default {
  id: 'ipv6-expand',
  title: 'IPv6 Expander',
  about: 'Write an IPv6 address in full or as short as possible, and see its type.',
  icon: 'globe',
  tags: ['Developer'],
  items: [
    {
      title: 'Expand or Shorten IPv6',
      keywords: ['ip', 'address', 'compress', 'ptr', 'arpa', 'link-local'],
      args: [{ name: 'address', placeholder: '2001:db8::1' }],
      run({ args }) {
        const groups = parse(args.address)
        if (!groups) throw new Error('Enter an IPv6 address, such as 2001:db8::1')
        return { title: 'IPv6 Address', list: rows(groups) }
      },
    },
  ],
  sources: [{ title: 'IPv6', match: /^\[?(?=[^ ]*:[^ ]*:)[\da-f:]{2,39}(\d{1,3}(\.\d{1,3}){3})?\]?$/i, top: true, search: (query) => (parse(query) ? rows(parse(query)) : []) }],
}

export const demo = '2001:db8::1'
export const tests = [
  { query: '2001:db8::1', rows: 4, first: '2001:db8::1', shows: ['2001:0db8:0000:0000:0000:0000:0000:0001', '1.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.8.b.d.0.1.0.0.2.ip6.arpa', 'For documentation'], preview: true, then: { pick: '2001:0db8', copies: '2001:0db8:0000:0000:0000:0000:0000:0001' } },
  { query: '2001:0DB8:0000:0001:0000:0000:0000:0001', first: '2001:db8:0:1::1' },
  { query: '2001:0:0:1:0:0:0:1', first: '2001:0:0:1::1' },
  { query: '2001:db8:0:1:1:1:1:1', first: '2001:db8:0:1:1:1:1:1' },
  { query: '1:0:0:2:3:0:0:4', first: '1::2:3:0:0:4' },
  { query: '0:0:0:0:0:0:0:0', first: '::', shows: 'Unspecified' },
  { query: '::ffff:192.0.2.128', rows: 5, first: '::ffff:c000:280', shows: '192.0.2.128' },
  { query: '::ffff:0:0:1', rows: 4, hides: 'IPv4' },
  { query: 'fe80::1ff:fe23:4567:890a', shows: 'Link-local' },
  { query: 'fd00::', first: 'fd00::', shows: ['Unique local', '[fd00::]'] },
  { query: '3fff::1', shows: 'For documentation' },
  { query: '64:ff9b::1.2.3.4', first: '64:ff9b::102:304', shows: 'NAT64' },
  { query: '2a00:1450::1', shows: 'Global' },
  { query: '12:30:45', rows: 0 },
  { query: '1::2::3', rows: 0 },
  { item: 0, args: { address: 'fe80::1%eth0/64' }, first: 'fe80::1' },
  { item: 0, args: { address: '10.0.0.1' }, fails: 'Enter an IPv6 address' },
]
