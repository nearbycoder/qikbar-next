export default {
  id: 'crates-search',
  title: 'Rust Crates',
  about: 'Search crates.io and copy the command that adds a crate.',
  icon: 'package',
  tags: ['Live'],
  items: [
    {
      title: 'Search Rust Crates',
      keywords: ['cargo', 'crates.io', 'library', 'package'],
      run: () => ({
        title: 'crates.io',
        placeholder: 'Crate name or keyword',
        empty: 'Type a crate name, such as serde',
        wait: 500,
        async list(query, { signal }) {
          if (!query.trim()) return []
          const res = await fetch(`https://crates.io/api/v1/crates?per_page=20&q=${encodeURIComponent(query)}`, { signal })
          if (!res.ok) throw new Error('crates.io is not answering. Try again in a minute.')
          return (await res.json()).crates.map((c) => ({
            title: c.name,
            subtitle: c.description?.trim(),
            icon: 'package',
            hint: `${c.max_stable_version ?? c.max_version}, ${c.downloads.toLocaleString(undefined, { notation: 'compact' })} downloads`,
            copy: `cargo add ${c.name}`,
            actions: [
              { title: 'Open Documentation', icon: 'book', run: (ctx) => ctx.go(`https://docs.rs/${c.name}`) },
              { title: 'Open on crates.io', icon: 'external', run: (ctx) => ctx.go(`https://crates.io/crates/${c.name}`) },
              { title: 'Copy Cargo.toml Line', icon: 'copy', run: () => ({ copy: `${c.name} = "${c.max_stable_version ?? c.max_version}"` }) },
            ],
          }))
        },
      }),
    },
  ],
}

export const demo = 'search rust crates'
export const live = 'https://crates.io/api/v1/crates?per_page=1&q=serde'

const mock = {
  'https://crates.io/api/v1/crates?per_page=20&q=serde%20json': { crates: [{ name: 'serde_json', description: 'A JSON file format\n', max_stable_version: '1.0.149', max_version: '2.0.0-rc.1', downloads: 1234567890 }, { name: 'early', description: null, max_stable_version: null, max_version: '0.1.0-alpha', downloads: 7 }] },
  'https://crates.io/api/v1/crates?per_page=20&q=zzz': { crates: [] },
}
export const tests = [
  {
    mock: {
      'https://crates.io/': {
        crates: [
          { name: 'serde_json', description: 'A JSON serialization file format', max_stable_version: '1.0.149', downloads: 1234567890 },
          { name: 'simd-json', description: 'High performance JSON parser based on a port of simdjson', max_stable_version: '0.17.0', downloads: 24100000 },
          { name: 'serde_json_path', description: 'Query serde_json Values with JSONPath', max_stable_version: '0.7.2', downloads: 7300000 },
          { name: 'json5', description: 'A Rust JSON5 serializer and deserializer which speaks Serde', max_stable_version: '1.3.0', downloads: 98400000 },
        ],
      },
    },
    item: 0,
    type: 'json',
    rows: 4,
    shows: '24M downloads',
    preview: true,
  },
  { mock, item: 0, rows: 0, shows: 'such as serde', then: [{ type: 'serde json', rows: 2, shows: ['1.0.149, 1.2B downloads', '0.1.0-alpha, 7 downloads'] }, { pick: 0, copies: 'cargo add serde_json' }] },
  { mock, item: 0, type: 'serde json', action: 'Cargo.toml', copies: 'serde_json = "1.0.149"' },
  { mock, item: 0, type: 'serde json', action: 'Documentation', opens: 'https://docs.rs/serde_json' },
  { mock, item: 0, type: 'zzz', rows: 0 },
  { mock: { 'https:': 429 }, item: 0, type: 'x', fails: 'crates.io is not answering' },
]
