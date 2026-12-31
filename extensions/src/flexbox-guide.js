// Section, then what you want = the CSS that does it.
const GUIDE = `Recipes, on the container
Center in both directions=display: flex; justify-content: center; align-items: center;
Logo left, menu right=display: flex; justify-content: space-between; align-items: center;
Cards that wrap by themselves=display: flex; flex-wrap: wrap; gap: 16px;
Page with its footer at the bottom=display: flex; flex-direction: column; min-height: 100dvh;
Recipes, on an item
The footer of such a page=margin-block-start: auto;
Push this item to the far end=margin-inline-start: auto;
Column as wide as the others=flex: 1 1 0; min-width: 0;
Sidebar with a fixed width=flex: 0 0 240px;
Let long text shrink and cut off=min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
Direction and wrapping, on the container
Items in a row, the default=flex-direction: row;
Items in a column=flex-direction: column;
Row in reverse, for the eye only=flex-direction: row-reverse;
Wrap onto new lines=flex-wrap: wrap;
Space between items=gap: 16px;
Along the main axis, on the container
Items at the start, the default=justify-content: flex-start;
Items in the middle=justify-content: center;
Items at the end=justify-content: flex-end;
First and last at the edges, equal gaps=justify-content: space-between;
Half a gap at the edges=justify-content: space-around;
The same gap everywhere=justify-content: space-evenly;
Across the main axis, on the container
Stretch to the same height, the default=align-items: stretch;
Center across=align-items: center;
Align to the top=align-items: flex-start;
Align to the bottom=align-items: flex-end;
Line up the first lines of text=align-items: baseline;
Spread the wrapped lines=align-content: space-between;
On one item
Grow into free space=flex-grow: 1;
Never shrink=flex-shrink: 0;
Size before growing and shrinking=flex-basis: 200px;
Grow, shrink and ignore content size=flex: 1;
Grow and shrink from content size=flex: auto;
Stay at content or set size=flex: none;
Align this item differently=align-self: flex-end;
Move first without changing the HTML=order: -1;`

const rows = () => {
  let section
  return GUIDE.split('\n').flatMap((line) => {
    const [title, css] = line.split('=')
    if (!css) return (section = title), []
    return { title, subtitle: css, section, copy: css.replace(/; /g, ';\n') }
  })
}

export default {
  id: 'flexbox-guide',
  title: 'Flexbox Guide',
  about: 'Say what the layout should do and copy the flexbox CSS for it.',
  icon: 'layers',
  tags: ['Design'],
  items: [
    {
      title: 'Search Flexbox Guide',
      keywords: ['css', 'flex', 'center', 'justify-content', 'align-items', 'layout', 'cheat sheet'],
      run: () => ({ title: 'Flexbox Guide', placeholder: 'center, wrap, align-items…', empty: 'Nothing found. Try center, gap, grow or a property name.', list: rows() }),
    },
  ],
}

export const demo = 'flexbox guide'
export const tests = [
  { item: 0, rows: 34, preview: true, first: 'Center in both directions', then: { pick: 0, copies: 'display: flex;\njustify-content: center;\nalign-items: center;' } },
  { item: 0, type: 'space-evenly', rows: 1, first: 'The same gap everywhere', then: { enter: true, copies: 'justify-content: space-evenly;' } },
  { item: 0, type: 'on one item', rows: 8 },
  { item: 0, type: 'footer', rows: 2, shows: ['min-height: 100dvh', 'margin-block-start: auto'] },
  { item: 0, type: 'float', rows: 0, shows: 'Nothing found' },
]
