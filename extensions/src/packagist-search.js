export default {
  id: 'packagist-search',
  title: 'PHP Packages',
  about: 'Search Packagist and copy the Composer command.',
  icon: 'package',
  tags: ['Live'],
  items: [
    {
      title: 'Search PHP Packages',
      keywords: ['composer', 'packagist', 'library', 'laravel', 'symfony'],
      run: () => ({
        title: 'Packagist',
        placeholder: 'Package name or keyword',
        empty: 'Type a package name, such as monolog',
        wait: 300,
        async list(query, { signal }) {
          if (!query.trim()) return []
          const res = await fetch(`https://packagist.org/search.json?per_page=20&q=${encodeURIComponent(query)}`, { signal })
          if (!res.ok) throw new Error('Packagist is not answering. Try again in a minute.')
          // Virtual packages are names that others provide, and can't be installed.
          return (await res.json()).results.filter((p) => !p.virtual).map((p) => ({
            title: p.name,
            subtitle: [p.abandoned && 'Abandoned', p.description].filter(Boolean).join(', '),
            icon: p.abandoned ? 'alert' : 'package',
            hint: `${p.downloads.toLocaleString(undefined, { notation: 'compact' })} installs`,
            copy: `composer require ${p.name}`,
            actions: [
              { title: 'Copy Dev Command', icon: 'copy', run: () => ({ copy: `composer require --dev ${p.name}` }) },
              { title: 'Open on Packagist', icon: 'external', run: (ctx) => ctx.go(p.url) },
              ...(p.repository ? [{ title: 'Open Repository', icon: 'git', run: (ctx) => ctx.go(p.repository) }] : []),
            ],
          }))
        },
      }),
    },
  ],
}

export const demo = 'search php packages'
export const live = 'https://packagist.org/search.json?per_page=1&q=monolog'

const mock = {
  'https://packagist.org/search.json?per_page=20&q=monolog': {
    results: [
      { name: 'monolog/monolog', description: 'Sends your logs', url: 'https://packagist.org/packages/monolog/monolog', repository: 'https://github.com/Seldaek/monolog', downloads: 1188504182 },
      { name: 'old/log', description: '', url: 'https://packagist.org/packages/old/log', downloads: 12, abandoned: 'monolog/monolog' },
      { name: 'psr/log-implementation', description: '', url: 'https://packagist.org/providers/psr/log-implementation', repository: '', virtual: true },
    ],
  },
  'https://packagist.org/search.json?per_page=20&q=zzz': { results: [] },
}
export const tests = [
  {
    mock: {
      'https://packagist.org/': {
        results: [
          { name: 'guzzlehttp/guzzle', description: 'Guzzle is a PHP HTTP client library', url: 'https://packagist.org/packages/guzzlehttp/guzzle', downloads: 985000000 },
          { name: 'symfony/http-client', description: 'Provides powerful methods to fetch HTTP resources synchronously or asynchronously', url: 'https://packagist.org/packages/symfony/http-client', downloads: 312000000 },
          { name: 'php-http/discovery', description: 'Finds and installs PSR-7, PSR-17, PSR-18 and HTTPlug implementations', url: 'https://packagist.org/packages/php-http/discovery', downloads: 405000000 },
          { name: 'nyholm/psr7', description: 'A fast PHP7 implementation of PSR-7', url: 'https://packagist.org/packages/nyholm/psr7', downloads: 298000000 },
        ],
      },
    },
    item: 0,
    type: 'http client',
    rows: 4,
    shows: '985M installs',
    preview: true,
  },
  { mock, item: 0, rows: 0, shows: 'such as monolog', then: [{ type: 'monolog', rows: 2, shows: ['1.2B installs', 'Abandoned'] }, { pick: 0, copies: 'composer require monolog/monolog' }] },
  { mock, item: 0, type: 'monolog', action: 'Dev Command', copies: 'composer require --dev monolog/monolog' },
  { mock, item: 0, type: 'monolog', action: 'Open Repository', opens: 'https://github.com/Seldaek/monolog' },
  { mock, item: 0, type: 'zzz', rows: 0 },
  { mock: { 'https:': 500 }, item: 0, type: 'x', fails: 'Packagist is not answering' },
]
