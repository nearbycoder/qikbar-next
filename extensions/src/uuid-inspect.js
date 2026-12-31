const VERSIONS = {
  1: 'time and network card',
  2: 'DCE security',
  3: 'MD5 of a name',
  4: 'random',
  5: 'SHA-1 of a name',
  6: 'time first, then network card',
  7: 'Unix time, then random',
  8: 'custom',
}

function inspect(text) {
  const hex = text.replace(/^urn:uuid:|[{}\s-]/gi, '').toLowerCase()
  if (!/^[\da-f]{32}$/.test(hex)) throw new Error('A UUID has 32 hex digits, such as 0190163d-8694-739b-aea5-966c26f8ad91')
  const uuid = hex.replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-')
  const facts = []
  const standard = /[89ab]/.test(hex[16])
  const version = hex[12]
  if (/^0+$/.test(hex)) facts.push(['Kind', 'Nil UUID, all zeros'])
  else if (/^f+$/.test(hex)) facts.push(['Kind', 'Max UUID, all ones'])
  else if (!standard) facts.push(['Variant', /[0-7]/.test(hex[16]) ? 'NCS, before the standard' : /[cd]/.test(hex[16]) ? 'Microsoft GUID, before the standard' : 'Reserved'])
  else {
    facts.push(['Version', `${version}: ${VERSIONS[version] ?? 'not a defined version'}`])
    let ms
    if (version === '7') ms = parseInt(hex.slice(0, 12), 16)
    if (/[16]/.test(version)) {
      const ticks = version === '1' ? hex.slice(13, 16) + hex.slice(8, 12) + hex.slice(0, 8) : hex.slice(0, 12) + hex.slice(13, 16)
      // 100 ns steps since the Gregorian calendar began, 15 October 1582.
      ms = Number(BigInt('0x' + ticks) / 10000n) - 12219292800000
      const node = hex.slice(20).match(/../g).join(':')
      facts.push([parseInt(hex[21], 16) & 1 ? 'Node, random' : 'Node, a MAC address', node], ['Clock sequence', `${parseInt(hex.slice(16, 20), 16) & 0x3fff}`])
    }
    if (ms !== undefined) facts.splice(1, 0, ['Created', new Date(ms).toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'long' })], ['Created, ISO', new Date(ms).toISOString()])
  }
  facts.push(['UUID', uuid], ['As a number', `${BigInt('0x' + hex)}`])
  return facts.map(([hint, title]) => ({ id: hint, title, hint, icon: /^Created/.test(hint) ? 'clock' : 'key', copy: title }))
}

export default {
  id: 'uuid-inspect',
  title: 'UUID Inspector',
  about: 'See the version of a UUID and, when it holds one, the time it was made.',
  icon: 'search',
  tags: ['Developer'],
  items: [
    {
      title: 'Inspect UUID',
      keywords: ['guid', 'decode', 'version', 'timestamp', 'variant', 'validate'],
      args: [{ name: 'uuid', placeholder: '0190163d-8694-739b-aea5-966c26f8ad91' }],
      run: ({ args }) => ({ title: 'UUID', list: inspect(args.uuid) }),
    },
  ],
  sources: [{ title: 'UUID', match: /^(urn:uuid:)?\{?[\da-f]{8}-([\da-f]{4}-){3}[\da-f]{12}\}?$/i, search: (query) => inspect(query).slice(0, 3) }],
}

// The examples of RFC 9562, appendix A: all made on 22 February 2022 at 19:22:22 UTC.
export const demo = '017f22e2-79b0-7cc3-98c4-dc0c0c07398f'
const time = '2022-02-22T19:22:22.000Z'
export const tests = [
  { query: demo, rows: 3, first: '7: Unix time, then random', shows: time, preview: true, then: { pick: '.000Z', copies: time } },
  { item: 0, args: { uuid: 'C232AB00-9414-11EC-B3C8-9F6BDECED846' }, rows: 7, first: '1: time and network card', shows: [time, 'Node, random', '9f:6b:de:ce:d8:46', '13256'] },
  { item: 0, args: { uuid: '{1EC9414C-232A-6B00-B3C8-9F6BDECED846}' }, first: '6: time first, then network card', shows: time },
  { item: 0, args: { uuid: '919108f752d133205bacf847db4148a8' }, shows: 'NCS' },
  { item: 0, args: { uuid: '919108f7-52d1-4320-9bac-f847db4148a8' }, first: '4: random', rows: 3 },
  { item: 0, args: { uuid: '00000000-0000-0000-0000-000000000000' }, first: 'Nil UUID, all zeros', shows: 'As a number' },
  { item: 0, args: { uuid: '1234' }, fails: 'A UUID has 32 hex digits' },
  { query: '017f22e2-79b0', rows: 0 },
]
