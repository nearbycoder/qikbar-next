const read = (ctx) => ctx.store.get('text') ?? ''

/** Replace the text, with a way back. */
function write(ctx, text, title) {
  const before = read(ctx)
  ctx.store.set('text', text)
  ctx.toast({ title, undo: () => ctx.store.set('text', before) })
}

export default {
  id: 'scratchpad',
  title: 'Scratchpad',
  about: 'One page for loose text, always a few keys away. It stays in this browser.',
  icon: 'file',
  tags: ['Productivity'],
  items: [
    {
      title: 'Open Scratchpad',
      icon: 'edit',
      keywords: ['notepad', 'draft', 'jot', 'paper'],
      run: (ctx) => ({
        title: 'Scratchpad',
        button: 'Save',
        form: [{ name: 'text', label: 'Scratchpad', type: 'textarea', value: read(ctx), placeholder: 'Anything', optional: true }],
        submit({ text }) {
          write(ctx, text, 'Scratchpad saved')
          ctx.close()
        },
      }),
    },
    {
      title: 'Add to Scratchpad',
      icon: 'plus',
      keywords: ['append', 'jot', 'note', 'selection'],
      args: [{ name: 'text', placeholder: 'Text, or nothing for the selected text', optional: true }],
      run(ctx) {
        const text = ctx.args.text || ctx.selection
        if (!text.trim()) throw new Error('Type some text, or select some on the page first')
        write(ctx, [read(ctx).trimEnd(), text].filter(Boolean).join('\n'), 'Added to the scratchpad')
      },
    },
    {
      title: 'Copy Scratchpad',
      quiet: true,
      keywords: ['notepad'],
      run(ctx) {
        if (!read(ctx)) throw new Error('The scratchpad is empty')
        return { copy: read(ctx) }
      },
    },
  ],
}

export const demo = 'scratchpad'

const store = { text: 'one' }
export const tests = [
  { store, item: 'Open', shows: 'one', then: { submit: { text: 'two\nthree' }, stores: { text: 'two\nthree' }, shows: 'saved', closed: true } },
  { store, item: 'Add', args: { text: 'two' }, stores: { text: 'one\ntwo' }, shows: 'Added', then: { undo: true, stores: { text: 'one' } } },
  { selection: 'from the page', item: 'Add', stores: { text: 'from the page' } },
  { item: 'Add', fails: 'select some on the page' },
  { store, item: 'Copy', copies: 'one' },
  { item: 'Copy', fails: 'is empty' },
  { store: { text: 'Train at 14:20, platform 6. Ask Leo about the keys.' }, item: 'Open', shows: 'platform 6', preview: true },
]
