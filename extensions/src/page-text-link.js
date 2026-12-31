const words = (text) => text.trim().split(/\s+/)
const flat = (text) => words(text).join(' ')
const LETTER = '[\\p{L}\\p{N}]'
/** A dash has a meaning in text fragments, so it needs escaping too. */
const encode = (text) => encodeURIComponent(text).replaceAll('-', '%2D')

/** Browsers find whole words only, so a word that was selected in part is completed from the page. */
function whole(selection) {
  const page = flat(document.body.innerText)
  const text = flat(selection)
  const at = page.indexOf(text)
  const find = (pattern) => page.match(new RegExp(pattern.replace('_', text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), 'u'))
  // Languages without spaces have no such words to complete.
  if (at < 0 || /[\p{sc=Han}\p{sc=Hira}\p{sc=Kana}\p{sc=Thai}]/u.test(text) || find(`(?<!${LETTER})_(?!${LETTER})`)) return selection.trim()
  const [before, after] = [page.slice(0, at), page.slice(at + text.length)]
  const more = (part, side) => part.match(new RegExp(side, 'u'))?.[0] ?? ''
  return more(before, LETTER + '+$') + selection.trim() + more(after, '^' + LETTER + '+')
}

function link(selection) {
  const text = whole(selection)
  // Each part must stay inside one block or table cell of the page, so a long selection is given by its start and end.
  const lines = text.split(/\s*[\n\t]\s*/)
  const long = lines[1] || text.length > 150
  const [first, last] = [words(lines[0]), words(lines.at(-1))]
  const half = lines[1] ? 6 : Math.min(6, Math.floor(first.length / 2))
  const parts = long && half ? [first.slice(0, half), last.slice(-half)] : [first]
  return location.href.replace(/:~:.*/, '').replace(/#$/, '') + (location.hash.replace(/:~:.*/, '').length > 1 ? '' : '#') + ':~:text=' + parts.map((p) => encode(p.join(' '))).join(',')
}

const seen = (text) => (flat(document.body.innerText).split(flat(text)).length > 2 ? 'Link copied. This text is on the page more than once, so it opens the first.' : 'Link to the text copied')

export default {
  id: 'page-text-link',
  title: 'Link to Selected Text',
  about: 'Copy a link that opens the page and highlights the text you selected.',
  icon: 'link',
  tags: ['Page'],
  items: [
    {
      title: 'Copy Link to Selected Text',
      keywords: ['highlight', 'text fragment', 'quote', 'share', 'selection'],
      run: ({ selection }) =>
        selection.trim()
          ? { copy: link(selection), toast: seen(selection) }
          : {
              title: 'Link to Text',
              placeholder: 'Text on this page',
              empty: 'Nothing was selected. Type some text that is on this page.',
              wait: 0,
              list: (query) => (query.trim() ? [{ title: query, subtitle: 'Copy a link to this text', copy: link(query) }] : []),
            },
    },
  ],
}

export const demo = 'link to selected text'

const html = '<p>Bees sleep, too. Bees rest five to eight hours a day.</p>'
export const tests = [
  { html, selection: ' five to eight hours ', item: 0, copies: 'https://site.example/page#:~:text=five%20to%20eight%20hours', shows: 'Link to the text copied' },
  { html, selection: 'Bees', item: 0, copies: /text=Bees$/, shows: 'more than once' },
  { html, selection: 'ive to eight hour', item: 0, copies: /text=five%20to%20eight%20hours$/ },
  { html, selection: 'est five', item: 0, copies: /text=rest%20five$/ },
  { selection: 'Name\tPrice', item: 0, copies: /text=Name,Price$/ },
  { html, url: 'https://site.example/page#top', selection: 'well-known, really', item: 0, copies: 'https://site.example/page#top:~:text=well%2Dknown%2C%20really' },
  { html, url: 'https://site.example/#:~:text=old', selection: 'new', item: 0, copies: 'https://site.example/#:~:text=new' },
  { selection: 'The first heading\n\nThen a paragraph with quite a few more words', item: 0, copies: 'https://site.example/page#:~:text=The%20first%20heading,with%20quite%20a%20few%20more%20words' },
  {
    selection: 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty and then it still goes on for a while longer',
    item: 0,
    copies: 'https://site.example/page#:~:text=one%20two%20three%20four%20five%20six,goes%20on%20for%20a%20while%20longer',
  },
  { item: 0, rows: 0, shows: 'Nothing was selected', then: [{ type: 'Bees rest five to eight hours a day' }, { pick: 0, copies: 'https://site.example/page#:~:text=Bees%20rest%20five%20to%20eight%20hours%20a%20day' }] },
]
