const KINDS = { Highlights: 'selected', Events: 'events', Births: 'births', Deaths: 'deaths', Holidays: 'holidays' }

export default {
  id: 'wikipedia-today',
  title: 'On This Day',
  about: 'What happened on this day in history, from Wikipedia.',
  icon: 'history',
  tags: ['Live'],
  items: [
    {
      title: 'Show What Happened on This Day',
      keywords: ['history', 'today', 'birthday', 'wikipedia'],
      args: [
        { name: 'kind', options: Object.keys(KINDS), optional: true },
        { name: 'date', placeholder: 'Date (today)', type: 'date', optional: true },
      ],
      run({ args }) {
        // Noon keeps the day the same in every time zone.
        const date = args.date ? new Date(args.date + 'T12:00') : new Date()
        const path = [date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, '0')).join('/')
        return {
          title: `${args.kind}, ${date.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}`,
          placeholder: 'Year, person or place',
          empty: 'Nothing found',
          split: true,
          filter: true,
          async list(_, { signal }) {
            const res = await fetch(`https://en.wikipedia.org/api/rest_v1/feed/onthisday/${KINDS[args.kind]}/${path}`, { signal })
            if (!res.ok) throw new Error('Wikipedia is not answering. Try again in a minute.')
            return Object.values(await res.json())[0].map(({ text, year, pages }, i) => {
              const page = pages[0]
              return {
                id: String(i),
                title: text.slice(0, 280),
                icon: 'history',
                keywords: [String(year)],
                hint: year < 0 ? `${-year} BC` : year && String(year),
                detail: `${text}\n\n${pages.slice(0, 3).map((p) => `## [${p.titles.normalized}](${p.content_urls.desktop.page})\n\n${p.thumbnail ? `![](${p.thumbnail.source})\n\n` : ''}${p.extract}`).join('\n\n')}`,
                ...(page ? { href: page.content_urls.desktop.page } : { copy: text }),
                actions: [{ title: 'Copy Text', icon: 'copy', run: () => ({ copy: year ? `${year}: ${text}` : text }) }],
              }
            })
          },
        }
      },
    },
  ],
}

export const demo = 'this day history'
export const live = 'https://en.wikipedia.org/api/rest_v1/feed/onthisday/selected/01/15'
export const net = ['en.wikipedia.org', 'thumb.wikimedia.org', 'upload.wikimedia.org']

const page = { titles: { normalized: 'Flight 1549' }, content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Flight_1549' } }, extract: 'A flight that landed on a river.', thumbnail: { source: 'https://upload.wikimedia.org/p.jpg' } }
const FEED = 'https://en.wikipedia.org/api/rest_v1/feed/onthisday/'
const mock = {
  [FEED + 'selected/01/15']: { selected: [{ text: 'A plane lands on the Hudson.', year: 2009, pages: [page, { ...page, thumbnail: undefined }] }, { text: 'Otho seizes power.', year: 69, pages: [] }] },
  [FEED + 'births/03/09']: { births: [{ text: 'Somebody', year: -12, pages: [page] }] },
  [FEED + 'holidays/01/15']: { holidays: [{ text: 'Arbor Day (Egypt)', pages: [page] }] },
}
const wiki = (year, text, title, extract) => ({ year, text, pages: [{ ...page, titles: { normalized: title }, extract, thumbnail: undefined }] })
export const tests = [
  { mock, item: 0, rows: 2, shows: ['Highlights, January 15', '2009', '## [Flight 1549](https://en.wikipedia.org/wiki/Flight_1549)\n\n![](https://upload.wikimedia.org/p.jpg)'], then: [{ type: '2009', rows: 1 }, { pick: 0, opens: page.content_urls.desktop.page }] },
  { mock, item: 0, pick: 'Otho', copies: 'Otho seizes power.' },
  { mock, item: 0, args: { kind: 'Births', date: '1999-03-09' }, shows: ['Births, March 9', '12 BC'], then: { action: 'Copy Text', copies: /Somebody/ } },
  { mock, item: 0, args: { kind: 'Holidays' }, action: 'Copy Text', copies: 'Arbor Day (Egypt)' },
  { mock: { 'https:': 500 }, item: 0, fails: 'Wikipedia is not answering' },
  {
    mock: {
      [FEED + 'selected/01/15']: {
        selected: [
          wiki(2009, 'US Airways Flight 1549 lands safely on the Hudson River after losing both engines.', 'US Airways Flight 1549', 'A flight from New York that struck a flock of birds soon after takeoff. All 155 people on board survived.'),
          wiki(2001, 'Wikipedia, a free encyclopedia that anyone can edit, goes online.', 'Wikipedia', 'A free online encyclopedia.'),
          wiki(1967, 'The first Super Bowl is played in Los Angeles.', 'Super Bowl I', 'The Green Bay Packers beat the Kansas City Chiefs.'),
          wiki(1759, 'The British Museum in London opens to the public.', 'British Museum', 'A museum of human history, art and culture.'),
          wiki(1559, 'Elizabeth I is crowned Queen of England.', 'Elizabeth I', 'Queen of England and Ireland until 1603.'),
        ],
      },
    },
    item: 0,
    rows: 5,
    shows: 'All 155 people on board survived',
    preview: true,
  },
]
