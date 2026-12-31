let grid
const hide = () => {
  grid?.remove()
  grid = undefined
}

export default {
  id: 'grid-overlay',
  title: 'Grid Overlay',
  about: 'Lay a column grid over the page to check how things line up.',
  icon: 'grid',
  tags: ['Page'],
  items: [
    {
      title: 'Show Column Grid',
      keywords: ['layout', 'overlay', 'columns', 'align', 'guides', 'design'],
      args: [
        { name: 'columns', placeholder: 'Columns (12)', type: 'number', optional: true },
        { name: 'gap', placeholder: 'Gap in px (24)', type: 'number', optional: true },
        { name: 'width', placeholder: 'Max width in px (1200)', type: 'number', optional: true },
      ],
      run({ args, toast }) {
        const [n, gap, width] = [args.columns || 12, args.gap || 24, args.width || 1200].map(Number)
        if (!(n >= 1 && n <= 48 && n % 1 === 0)) throw new Error('Choose from 1 to 48 columns')
        if (!(gap >= 0 && width > 0)) throw new Error('Gap and width must be positive')
        hide()
        grid = document.createElement('div')
        grid.style.cssText = `position:fixed;inset:0;z-index:2147483646;pointer-events:none;box-sizing:border-box;max-width:${width}px;margin:0 auto;display:grid;grid-template-columns:repeat(${n},1fr);gap:${gap}px`
        for (let i = 0; i < n; i++) grid.appendChild(document.createElement('div')).style.background = '#f43f5e22'
        document.documentElement.append(grid)
        toast({ title: `${n} columns, ${gap} px apart`, undo: hide })
      },
    },
    {
      title: 'Hide Column Grid',
      quiet: true,
      run: () => (hide(), { toast: 'Grid hidden' }),
    },
  ],
}

export const demo = 'show column grid'

const last = (document) => document.documentElement.lastElementChild
export const tests = [
  {
    item: 0,
    shows: '12 columns, 24 px apart',
    check: ({ document }) => last(document).children.length === 12 && last(document).style.maxWidth === '1200px',
    then: [
      { item: 0, args: { columns: 4, gap: 0 }, check: ({ document }) => last(document).children.length === 4 && document.documentElement.children.length === 3 },
      { item: 1, shows: 'Grid hidden', check: ({ document }) => last(document).localName === 'body' },
    ],
  },
  { item: 0, then: { undo: true, check: ({ document }) => last(document).localName === 'body' } },
  { item: 0, args: { columns: 100 }, fails: 'from 1 to 48' },
  { item: 0, args: { width: -5 }, fails: 'must be positive' },
]
