// The most exact range comes first.
const RANGES = `255.255.255.255/32|Broadcast to everyone in this network
0.0.0.0/8|“This network”; 0.0.0.0 means every address of this computer
10.0.0.0/8|Private, large networks and VPNs
100.64.0.0/10|Shared by customers of a provider (CGNAT), also Tailscale
127.0.0.0/8|Loopback, this computer
169.254.169.254/32|Metadata service of cloud servers
169.254.0.0/16|Link-local: the device got no address from DHCP
172.16.0.0/12|Private, also Docker’s networks
192.0.0.0/24|Reserved for protocols
192.0.2.0/24|For examples in documentation
198.51.100.0/24|For examples in documentation
203.0.113.0/24|For examples in documentation
192.168.0.0/16|Private, home and office networks
198.18.0.0/15|For speed tests of network devices
224.0.0.0/4|Multicast
240.0.0.0/4|Reserved, never used; 255.255.255.0 and the like are masks, not addresses`
  .split('\n')
  .map((line) => line.split('|'))

const number = (ip) => ip.split('.').reduce((sum, n) => sum * 256 + +n, 0)
const inside = (ip, range) => {
  const [from, bits] = range.split('/')
  const size = 2 ** (32 - bits)
  return Math.floor(number(ip) / size) === number(from) / size
}

function check(ip) {
  if (!ip.split('.').every((n) => n < 256)) throw new Error('Enter an IPv4 address, such as 192.168.1.10')
  const [range, about] = RANGES.find(([r]) => inside(ip, r)) ?? []
  const title = !range ? 'Public address, reachable from the internet' : /^Private/.test(about) ? 'Private address, not reachable from the internet' : 'Special address, not reachable from the internet'
  return { id: 'ip', title, subtitle: range && `${about} (${range})`, icon: range ? 'lock' : 'globe', copy: `${ip}: ${title}` }
}

export default {
  id: 'private-ip-check',
  title: 'Private IP Check',
  about: 'See whether an IPv4 address is private, public or reserved, and for what.',
  icon: 'lock',
  tags: ['Developer'],
  items: [
    {
      title: 'Check if IP Is Private',
      keywords: ['public', 'rfc 1918', 'reserved', 'cgnat', 'loopback', 'ipv4', 'range'],
      run: () => ({
        title: 'Private IP Check',
        placeholder: 'Address, or search the special ranges',
        empty: 'No special range for that',
        wait: 0,
        list: (query) =>
          /^\s*(\d+\.){3}\d+\s*$/.test(query) ? [check(query.trim())] : RANGES.filter((r) => r.join().toLowerCase().includes(query.trim().toLowerCase())).map(([title, subtitle]) => ({ title, subtitle, copy: title })),
      }),
    },
  ],
  sources: [{ title: 'IP Address', match: /^((25[0-5]|2[0-4]\d|1?\d?\d)(\.(?!$)|$)){4}$/, top: true, search: (query) => [check(query)] }],
}

export const demo = '172.20.0.5'
export const tests = [
  { query: '172.20.0.5', rows: 1, first: 'Private address, not reachable from the internet', shows: '172.16.0.0/12' },
  { query: '172.32.0.1', first: 'Public address, reachable from the internet', then: { pick: 0, copies: '172.32.0.1: Public address, reachable from the internet' } },
  { query: '100.127.255.255', first: /^Special/, shows: 'CGNAT' },
  { query: '100.128.0.0', first: /^Public/ },
  { query: '169.254.169.254', shows: 'Metadata' },
  { query: '192.169.0.1', first: /^Public/ },
  { query: '255.255.255.255', shows: 'Broadcast' },
  { query: '255.255.255.0', shows: 'masks' },
  { query: '1.2.3', rows: 0 },
  { query: '1.2.3.256', rows: 0 },
  { item: 0, rows: 16, then: { type: 'docker', rows: 1, first: '172.16.0.0/12' } },
  { item: 0, type: '10.1.1.300', fails: 'Enter an IPv4 address' },
  { item: 0, type: '100.64', rows: 1 },
  { item: 0, type: 'bluetooth', rows: 0, shows: 'No special range' },
]
