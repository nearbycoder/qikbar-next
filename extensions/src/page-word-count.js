/** The part of the page that holds the content. */
const main = () => document.querySelector('main, [role=main]') ?? (document.querySelectorAll('article').length === 1 ? document.querySelector('article') : document.body)

export default {
  id: 'page-word-count',
  title: 'Page Word Count',
  about: 'Count the words of this page or of the selected text, with the reading time.',
  icon: 'calculator',
  tags: ['Page'],
  items: [
    {
      title: 'Count Words on This Page',
      keywords: ['length', 'reading time', 'characters', 'sentences', 'selection', 'article'],
      run({ selection }) {
        const text = selection.trim() || main().innerText.trim()
        if (!text) throw new Error('This page has no text to count')
        const lang = document.documentElement.lang || undefined
        const count = (granularity) => [...new Intl.Segmenter(lang, { granularity }).segment(text)]
        const words = count('word').filter((w) => w.isWordLike).length
        // Averages for adults reading English (Brysbaert, 2019).
        const time = (perMinute) => {
          const s = Math.round((words / perMinute) * 60)
          return s < 60 ? `${s} s` : `${Math.round(s / 60)} min`
        }
        return {
          title: selection.trim() ? 'Selected Text' : main() === document.body ? 'Whole Page' : 'Main Text',
          empty: 'No such count',
          list: Object.entries({
            Words: words,
            'Reading time': time(238),
            'Time to read aloud': time(183),
            Characters: count('grapheme').length,
            'Characters without spaces': count('grapheme').filter((c) => c.segment.trim()).length,
            Sentences: count('sentence').filter((s) => s.segment.trim()).length,
            Paragraphs: text.split(/\n\s*\n/).length,
          }).map(([hint, value]) => ({ id: hint, title: value.toLocaleString(), hint, keywords: [hint], copy: String(value) })),
        }
      },
    },
  ],
}

export const demo = 'count words on this page'

const before = ({ document }) => void Object.defineProperty(document.querySelector('main'), 'innerText', { value: 'Hello world. It’s 5 o’clock 👩‍💻!\n\nThe end.' })
export const tests = [
  // Hello, world, It’s, 5, o’clock, The, end
  { html: '<nav>Menu</nav><main></main>', before, item: 0, rows: 7, first: '7', shows: ['Main Text', '2 s\nReading time', '2 s\nTime to read aloud', '40\nCharacters', '32\nCharacters without', '3\nSentences', '2\nParagraphs'], then: { pick: 0, copies: '7' } },
  { html: '<main></main>', before, selection: 'Two words', item: 0, first: '2', shows: ['Selected Text', '1\nSentences'] },
  { html: '<p>One two</p>', item: 0, first: '2', shows: 'Whole Page' },
  { html: '<main> </main>', item: 0, fails: 'no text to count' },
  {
    html: '<main></main>',
    before: ({ document }) => void Object.defineProperty(document.querySelector('main'), 'innerText', { value: Array(23).fill('Most bees sleep five to eight hours a day. Foragers rest at night, when it is too dark and too cold to fly. Young bees nap at any hour, often inside an empty cell. A tired bee dances less clearly, so the others find fewer flowers.').join('\n\n') }),
    item: 0,
    first: '1,058',
    shows: '4 min\nReading time',
    preview: true,
  },
]
