export default {
  id: 'page-edit',
  title: 'Edit Page',
  about: 'Change any text on the page for a screenshot or mockup. Nothing is saved.',
  icon: 'edit',
  tags: ['Page'],
  items: [
    {
      title: 'Edit Page Text',
      keywords: ['contenteditable', 'design mode', 'mockup', 'screenshot', 'change text'],
      run() {
        const on = document.designMode !== 'on'
        document.designMode = on ? 'on' : 'off'
        return { toast: on ? 'Click any text and type. Run it again to stop.' : 'Editing is off. Reload to undo your changes.' }
      },
    },
  ],
}

export const demo = 'edit page text'
export const tests = [
  {
    item: 0,
    shows: 'Click any text',
    check: ({ document }) => document.designMode === 'on',
    then: { item: 0, shows: 'Editing is off', check: ({ document }) => document.designMode === 'off' },
  },
]
