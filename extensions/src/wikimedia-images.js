const text = (html) => new DOMParser().parseFromString(html ?? '', 'text/html').body.textContent.trim().replace(/\s+/g, ' ')

export default {
  id: 'wikimedia-images',
  title: 'Free Images',
  about: 'Search free photos and drawings on Wikimedia Commons, with the credit to copy.',
  icon: 'image',
  tags: ['Live'],
  items: [
    {
      title: 'Search Free Images',
      keywords: ['photo', 'picture', 'wikimedia', 'creative commons', 'stock'],
      run: () => ({
        title: 'Wikimedia Commons',
        placeholder: 'What the picture shows',
        empty: 'Type what the picture shows',
        columns: 4,
        wait: 400,
        async grid(query, { signal }) {
          if (!query.trim()) return []
          const res = await fetch(
            `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=32&prop=imageinfo&iiprop=url%7Csize%7Cextmetadata&iiextmetadatafilter=Artist%7CLicenseShortName&iiurlwidth=320&format=json&formatversion=2&origin=*&gsrsearch=${encodeURIComponent(query + ' filetype:bitmap|drawing')}`,
            { signal },
          )
          if (!res.ok) throw new Error('Wikimedia Commons is not answering. Try again in a minute.')
          return ((await res.json()).query?.pages ?? [])
            .sort((a, b) => a.index - b.index)
            .map(({ pageid, title, imageinfo: [i] }) => {
              const name = title.replace(/^File:|\.\w+$/g, '')
              const artist = text(i.extmetadata.Artist?.value) || 'unknown author'
              const license = i.extmetadata.LicenseShortName?.value ?? 'see the page'
              return {
                id: String(pageid),
                title: name,
                image: i.thumburl,
                hint: `${i.width}×${i.height}`,
                href: i.descriptionurl,
                actions: [
                  { title: 'Copy Credit Line', icon: 'quote', run: () => ({ copy: `“${name}” by ${artist}, ${license}, via Wikimedia Commons: ${i.descriptionurl}` }) },
                  { title: 'Copy Image URL', icon: 'link', run: () => ({ copy: i.url.split('?')[0] }) },
                ],
              }
            })
        },
      }),
    },
  ],
}

export const demo = 'free images'
export const live = 'https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=1&gsrsearch=panda&prop=imageinfo&iiprop=url&format=json&origin=*'
export const net = ['commons.wikimedia.org', 'thumb.wikimedia.org', 'upload.wikimedia.org']

const image = (name, extmetadata) => ({ width: 1024, height: 683, thumburl: `https://thumb.wikimedia.org/${name}.jpg`, url: `https://upload.wikimedia.org/${name}.JPG?utm_source=x`, descriptionurl: `https://commons.wikimedia.org/wiki/File:${name}.JPG`, extmetadata })
const mock = {
  '/gsrsearch=red%20panda%20filetype/': {
    query: {
      pages: [
        { pageid: 2, index: 2, title: 'File:Panda.JPG', imageinfo: [image('Panda', {})] },
        { pageid: 1, index: 1, title: 'File:Red Panda.JPG', imageinfo: [image('Red_Panda', { Artist: { value: 'User <a href="/x">Bernard\n Landgraf</a>' }, LicenseShortName: { value: 'CC BY-SA 3.0' } })] },
      ],
    },
  },
  'https://commons.wikimedia.org/': { batchcomplete: true },
}
/** Drawings in place of the photos. */
const lakes = {
  'https://commons.wikimedia.org/': {
    query: {
      pages: [
        ['Moraine Lake', 2048, 1536, '#7dd3fc', '#475569', '#0e7490'], ['Jokulsarlon lake, Iceland', 2921, 1931, '#cbd5e1', '#64748b', '#67e8f9'], ['Lake Tenaya in Yosemite', 2000, 1738, '#38bdf8', '#a8a29e', '#1d4ed8'], ['Peyto Lake in winter', 8001, 2892, '#e0f2fe', '#94a3b8', '#bae6fd'],
        ['Chola Mountain Lake, Nepal', 4032, 2688, '#60a5fa', '#78350f', '#0f766e'], ['Lake Kinney', 4928, 3264, '#93c5fd', '#166534', '#2dd4bf'], ['Mountain lake before sunset', 4912, 3264, '#fdba74', '#4c1d95', '#7c3aed'], ['Lake Siskiyou', 5806, 3503, '#bfdbfe', '#334155', '#2563eb'],
      ].map(([title, width, height, sky, rock, water], i) => ({
        pageid: i + 1, index: i, title: `File:${title}.jpg`,
        imageinfo: [{ ...image(title.replaceAll(' ', '_'), {}), width, height, thumburl: `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80"><path fill="${sky}" d="M0 0h120v80H0z"/><path fill="${rock}" d="M0 52l${20 + 3 * i}-34 18 22 22-30 ${60 - 3 * i} 42z"/><path fill="${water}" d="M0 52h120v28H0z"/></svg>`)}` }],
      })),
    },
  },
}
export const tests = [
  { mock, item: 0, rows: 0, shows: 'Type what', then: [{ type: 'red panda', rows: 2, first: 'Red Panda', shows: '1024×683' }, { pick: 0, opens: 'https://commons.wikimedia.org/wiki/File:Red_Panda.JPG' }] },
  { mock, item: 0, type: 'red panda', action: 'Credit', copies: '“Red Panda” by User Bernard Landgraf, CC BY-SA 3.0, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Red_Panda.JPG' },
  { mock, item: 0, type: 'red panda', select: 1, action: 'Image URL', copies: 'https://upload.wikimedia.org/Panda.JPG' },
  { mock, item: 0, type: 'zzz', rows: 0 },
  { mock: { 'https:': 500 }, item: 0, type: 'x', fails: 'Commons is not answering' },
  { mock: lakes, item: 0, type: 'mountain lake', rows: 8, first: 'Moraine Lake', shows: '2048×1536', preview: true },
]
