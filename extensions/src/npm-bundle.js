const size = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(2)} MB` : `${(n / 1e3).toFixed(1)} kB`)

const count = (n, kind = '') => `${n} ${kind}${n === 1 ? 'dependency' : 'dependencies'}`

async function load(name, version, signal) {
  const res = await fetch(`https://registry.npmjs.org/${name}/${version}`, { signal })
  if (res.status === 404) throw new Error(`npm has no ${name}@${version}`)
  if (!res.ok) throw new Error('npm is not answering. Try again in a minute.')
  return res.json()
}

export default {
  id: 'npm-bundle',
  title: 'npm Package Size',
  about: 'See what an npm package installs: size, files, dependencies and module type.',
  icon: 'package',
  tags: ['Live'],
  items: [
    {
      title: 'Check npm Package Size',
      keywords: ['bundle', 'weight', 'dependencies', 'install', 'kb'],
      args: [{ name: 'name', placeholder: 'Package, such as express or preact@10.0.0' }],
      async run({ args, signal }) {
        const [, name, version = 'latest'] = args.name.trim().match(/^(@?[^@\s]+)(?:@(\S+))?$/) ?? []
        if (!name) throw new Error('Enter a package name, such as express')
        const p = await load(name, version, signal)
        const own = p.dist.unpackedSize ?? 0
        const known = own ? `${size(own)} unpacked` : 'size not known'
        const all = Object.entries(p.dependencies ?? {})
        // The registry doesn't resolve ranges, so the newest version stands in.
        const deps = await Promise.all(all.slice(0, 60).map(([d, range]) =>
          // “npm:other@1” installs another package under this name.
          load(range.match(/^npm:(@?[^@]+)/)?.[1] ?? d, 'latest', signal).then((x) => [d, range, x.dist.unpackedSize ?? 0], () => [d, range, 0]),
        ))
        const total = deps.reduce((n, d) => n + d[2], own)
        return {
          title: `${name}@${p.version}`,
          detail: `# ${known.replace('s', 'S')}\n\n${
            deps.length
              ? `${size(total)} with ${all.length > 60 ? 'the first 60 of ' : ''}${count(all.length, 'direct ')}, counted at the newest version. What those need comes on top.\n\n| Dependency | Range | Size |\n| --- | --- | ---: |\n${deps
                  .sort((a, b) => b[2] - a[2])
                  .map(([d, range, n]) => `| ${d} | ${range.replaceAll('|', '\\|')} | ${n ? size(n) : 'unknown'} |`)
                  .join('\n')}`
              : 'No dependencies.'
          }\n\nBundled and compressed code is usually much smaller.`,
          meta: Object.entries({
            Files: p.dist.fileCount,
            Modules: p.type === 'module' || p.module || JSON.stringify(p.exports)?.includes('"import"') ? 'ES modules' : 'CommonJS',
            Types: p.types || p.typings || JSON.stringify(p.exports)?.includes('"types"') ? 'Included' : 'Not included',
            License: p.license?.type ?? p.license,
            Node: p.engines?.node,
          }).filter((m) => m[1]).map(([label, value]) => ({ label, value: String(value) })),
          copy: `${name}@${p.version}: ${known}, ${count(all.length)}`,
          actions: [{ title: 'Browse the Files', icon: 'folder', run: (ctx) => ctx.go(`https://www.jsdelivr.com/package/npm/${name}?version=${p.version}`) }],
        }
      },
    },
  ],
}

export const demo = 'npm package size'
export const live = 'https://registry.npmjs.org/preact/latest'

const R = 'https://registry.npmjs.org/'
const mock = {
  [R + 'web/latest']: { version: '5.1.0', license: 'MIT', engines: { node: '>= 18' }, dist: { unpackedSize: 75600, fileCount: 16 }, dependencies: { ms: '^2.0.0', big: '1 || 2', gone: '*' } },
  [R + 'ms/latest']: { dist: { unpackedSize: 6700 } },
  [R + 'big/latest']: { dist: { unpackedSize: 1500000 } },
  [R + 'gone/latest']: 404,
  [R + 'old/latest']: { version: '0.1.0', license: { type: 'BSD' }, dist: {}, dependencies: { alias: 'npm:ms@^2' } },
  [R + '@a/kit/1.0.0']: { version: '1.0.0', module: 'x.mjs', types: 'x.d.ts', dist: {} },
  [R + 'down/latest']: 503,
}
const axios = {
  [R + 'axios/latest']: { version: '1.23.0', license: 'MIT', type: 'module', types: 'index.d.ts', dist: { unpackedSize: 2509028, fileCount: 94 }, dependencies: { 'form-data': '^4.0.6', 'follow-redirects': '^1.16.2', 'https-proxy-agent': '^5.0.1' } },
  [R + 'form-data/latest']: { dist: { unpackedSize: 90998 } },
  [R + 'follow-redirects/latest']: { dist: { unpackedSize: 32110 } },
  [R + 'https-proxy-agent/latest']: { dist: { unpackedSize: 43734 } },
}
export const tests = [
  {
    mock, item: 0, args: { name: 'web' },
    shows: ['# 75.6 kB unpacked', '1.58 MB with 3 direct', '| big | 1 \\|\\| 2 | 1.50 MB |\n| ms | ^2.0.0 | 6.7 kB |\n| gone | * | unknown |', 'CommonJS', 'Not included', '>= 18'],
    then: { enter: true, copies: 'web@5.1.0: 75.6 kB unpacked, 3 dependencies' },
  },
  { mock, item: 0, args: { name: '@a/kit@1.0.0' }, shows: ['No dependencies.', 'ES modules', 'Included'], hides: 'License', then: { action: 'Browse', opens: 'https://www.jsdelivr.com/package/npm/@a/kit?version=1.0.0' } },
  { mock, item: 0, args: { name: 'old' }, shows: ['# Size not known', '| alias | npm:ms@^2 | 6.7 kB |', 'BSD'], then: { enter: true, copies: 'old@0.1.0: size not known, 1 dependency' } },
  { mock, item: 0, args: { name: 'gone' }, fails: 'npm has no gone@latest' },
  { mock, item: 0, args: { name: 'down' }, fails: 'npm is not answering' },
  { item: 0, args: { name: 'two words' }, fails: 'Enter a package name' },
  { mock: axios, item: 0, args: { name: 'axios' }, shows: ['# 2.51 MB unpacked', '3 direct dependencies', '| form-data | ^4.0.6 | 91.0 kB |', 'Included'], then: { enter: true, copies: 'axios@1.23.0: 2.51 MB unpacked, 3 dependencies', preview: true } },
]
