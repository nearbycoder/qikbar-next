/** Titles arrive as HTML: `&quot;` is a quotation mark. */
const text = (html) => new DOMParser().parseFromString(html, 'text/html').body.textContent

export default {
  id: 'stack-overflow',
  title: 'Stack Overflow',
  about: 'Search questions on Stack Overflow and see which have an accepted answer.',
  icon: 'help',
  tags: ['Live'],
  items: [
    {
      title: 'Search Stack Overflow',
      keywords: ['question', 'answer', 'error', 'programming', 'stackoverflow'],
      run: () => ({
        title: 'Stack Overflow',
        placeholder: 'Error message or question',
        empty: 'Type a question. Add a tag in brackets, such as [css] center a div',
        // Every visitor gets 300 searches a day.
        wait: 600,
        async list(query, { signal }) {
          const tags = [...query.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1])
          const q = query.replace(/\[[^\]]*\]?/g, ' ').trim()
          if (!q && !tags[0]) return []
          const res = await fetch(
            `https://api.stackexchange.com/2.3/search/advanced?site=stackoverflow&pagesize=30&order=desc&sort=${q ? 'relevance' : 'votes'}&q=${encodeURIComponent(q)}&tagged=${encodeURIComponent(tags.join(';'))}`,
            { signal },
          )
          if (!res.ok) throw new Error('Stack Overflow is not answering. It allows 300 searches a day.')
          return (await res.json()).items.map((i) => ({
            id: String(i.question_id),
            title: text(i.title),
            subtitle: i.tags.join(', '),
            icon: i.accepted_answer_id ? 'check' : 'help',
            hint: `${i.score} votes, ${i.answer_count} answers`,
            href: i.link,
            actions: [
              ...(i.accepted_answer_id ? [{ title: 'Open Accepted Answer', icon: 'check', run: (ctx) => ctx.go(`https://stackoverflow.com/a/${i.accepted_answer_id}`) }] : []),
              { title: 'Copy Link', icon: 'link', run: () => ({ copy: i.link }) },
            ],
          }))
        },
      }),
    },
  ],
}

export const demo = 'stack overflow'
export const live = 'https://api.stackexchange.com/2.3/search/advanced?site=stackoverflow&pagesize=1&order=desc&sort=relevance&q=flatten%20array'

const API = 'https://api.stackexchange.com/2.3/search/advanced?site=stackoverflow&pagesize=30&order=desc'
const question = { question_id: 11, title: 'How to use &quot;flat&quot; &amp; map?', tags: ['javascript', 'arrays'], accepted_answer_id: 22, answer_count: 18, score: 218, link: 'https://stackoverflow.com/questions/11/flat' }
const mock = {
  [API + '&sort=relevance&q=center&tagged=css%3Bhtml']: { items: [question, { ...question, question_id: 12, accepted_answer_id: undefined }] },
  [API + '&sort=votes&q=&tagged=css']: { items: [question] },
  [API + '&sort=relevance&q=zzz&tagged=']: { items: [] },
}
export const tests = [
  {
    mock: {
      'https://api.stackexchange.com/': {
        items: [
          { ...question, question_id: 114543, title: 'How can I horizontally center an element?', tags: ['css', 'html'], score: 5012, answer_count: 133, link: 'https://stackoverflow.com/questions/114543' },
          { ...question, question_id: 19026884, title: 'Flexbox: center horizontally and vertically', tags: ['html', 'css', 'flexbox'], score: 978, answer_count: 16, link: 'https://stackoverflow.com/questions/19026884' },
          { ...question, question_id: 396145, title: 'How can I vertically center a div element for all browsers using CSS?', tags: ['html', 'css', 'vertical-alignment'], score: 1695, answer_count: 48, link: 'https://stackoverflow.com/questions/396145' },
          { ...question, question_id: 7273338, title: 'How to vertically align an image inside a div', tags: ['html', 'css'], score: 1757, answer_count: 37, link: 'https://stackoverflow.com/questions/7273338' },
        ],
      },
    },
    item: 0,
    type: 'center a div',
    rows: 4,
    shows: '978 votes, 16 answers',
    preview: true,
  },
  { mock, item: 0, rows: 0, shows: 'Type a question', then: [{ type: '[css][html] center', rows: 2, first: 'How to use "flat" & map?', shows: ['218 votes, 18 answers', 'javascript, arrays'] }, { pick: 0, opens: question.link }] },
  { mock, item: 0, type: '[css]', action: 'Accepted', opens: 'https://stackoverflow.com/a/22' },
  { mock, item: 0, type: 'zzz', rows: 0 },
  { item: 0, type: '[', rows: 0 },
  { mock: { 'https:': 400 }, item: 0, type: 'x', fails: '300 searches a day' },
]
