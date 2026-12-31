/** Links in the order they appear, with how often each one does. */
function find(text) {
  const found = new Map()
  for (let [url] of text.replaceAll('&amp;', '&').matchAll(/\b(?:https?:\/\/|www\.)[^\s<>"“”`|\\^{}]+/gi)) {
    // Punctuation after a link isn't part of it, and neither is a bracket that was opened before it.
    for (let now; now !== url; ) {
      now = url
      url = url.replace(/[.,;:!?'’*_…。，、；：！？）】」』]+$/, '')
      for (const [open, close] of ['()', '[]']) if (url.endsWith(close) && url.split(close).length > url.split(open).length) url = url.slice(0, -1)
    }
    if (URL.canParse(url.replace(/^www/i, 'https://www'))) found.set(url, (found.get(url) ?? 0) + 1)
  }
  return found
}

export default {
  id: 'extract-urls',
  title: 'Extract Links',
  about: 'Pull every web address out of a text.',
  icon: 'link',
  tags: ['Text'],
  items: [
    {
      title: 'Extract Links From Text',
      keywords: ['urls', 'web addresses', 'find', 'collect', 'https'],
      run: ({ selection }) => ({
        title: 'Extract Links',
        button: 'Find Links',
        form: [{ name: 'text', label: 'Text', type: 'textarea', value: selection }],
        submit({ text }) {
          const found = find(text)
          const all = [...found.keys()]
          if (!all.length) throw new Error('No links found. They start with https://, http:// or www.')
          return {
            title: 'Links',
            placeholder: 'Find a link',
            list: [
              { title: all.length > 1 ? `Copy All ${all.length} Links` : 'Copy the Only Link', icon: 'copy', copy: all.join('\n') },
              ...all.map((url) => ({
                id: url,
                title: url.slice(0, 200),
                icon: 'link',
                hint: found.get(url) > 1 ? `${found.get(url)} times` : '',
                copy: url,
                actions: [{ title: 'Open Link', icon: 'external', run: (ctx) => ctx.go(url.replace(/^www/i, 'https://www')) }],
              })),
            ],
          }
        },
      }),
    },
  ],
}

export const demo = 'extract links'
const text = 'See (https://en.wikipedia.org/wiki/Bar_(unit)), [docs](https://a.example/x?q=1#top). <a href="https://a.example/x?q=1#top">x</a> www.b.example! http://'
export const tests = [
  { item: 0, submit: { text: 'Agenda: https://docs.example.com/kickoff. Slides (https://slides.example.com/q1-plan), and [the budget](https://sheets.example.com/budget-2026). Agenda again: https://docs.example.com/kickoff, or www.example.com' }, preview: true, rows: 5, first: 'Copy All 4 Links', shows: '2 times' },
  {
    item: 0,
    submit: { text },
    rows: 4,
    shows: ['Copy All 3 Links', '2 times'],
    then: { pick: 0, copies: 'https://en.wikipedia.org/wiki/Bar_(unit)\nhttps://a.example/x?q=1#top\nwww.b.example' },
  },
  { item: 0, submit: { text }, then: { select: 'www', action: 'Open Link', opens: 'https://www.b.example' } },
  { selection: 'https://one.example.', item: 0, submit: {}, first: 'Copy the Only Link', then: { pick: 1, copies: 'https://one.example' } },
  { name: 'HTML and Chinese punctuation', item: 0, submit: { text: '<a href="https://a.example/?x=1&amp;y=2">x</a> 见 https://b.example/z。' }, then: { pick: 0, copies: 'https://a.example/?x=1&y=2\nhttps://b.example/z' } },
  { item: 0, submit: { text: 'no links' }, fails: 'No links found' },
]
