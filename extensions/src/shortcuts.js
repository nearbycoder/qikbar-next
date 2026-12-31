const BAR = [
  ['Open or close the bar', 'mod+k', 'If this site has not changed it'],
  ['Run the selected row', 'enter'],
  ['Run its second action', 'mod+enter'],
  ['Show all actions', 'mod+.'],
  ['Go back or close', 'escape'],
]

export default {
  id: 'shortcuts',
  title: 'Keyboard Shortcuts',
  about: 'List the keys that run this site’s commands, and the keys of the bar itself.',
  icon: 'keyboard',
  tags: ['Page'],
  items: [
    {
      title: 'Keyboard Shortcuts',
      keywords: ['hotkeys', 'keys', 'help', 'cheat sheet'],
      run({ bar }) {
        // The bar draws the keys of a row that has a shortcut.
        const list = [
          ...bar.items().filter((item) => item.shortcut),
          ...BAR.map(([title, shortcut, subtitle]) => ({ title, shortcut, subtitle, icon: 'command', section: 'Command bar' })),
        ]
        return {
          title: 'Keyboard Shortcuts',
          placeholder: 'Find a shortcut',
          empty: 'No such shortcut',
          list,
          actions: [{ title: 'Copy All', icon: 'copy', run: () => ({ copy: list.map((r) => `${r.shortcut}: ${r.title}`).join('\n') }) }],
        }
      },
    },
  ],
}

export const demo = 'keyboard shortcuts'

const site = [{ title: 'New Project', shortcut: 'mod+shift+p', href: '/new' }, { title: 'Settings', shortcut: 'g s', href: '/settings' }, { title: 'Pricing', href: '/pricing' }]
export const tests = [
  { site, item: 0, rows: 7, shows: ['mod+shift+p', 'g s', 'mod+k'], hides: 'Pricing', then: { pick: 'New Project', opens: '/new' } },
  { site, item: 0, select: 'Show all', action: 'Copy All', copies: /^mod\+shift\+p: New Project\n/ },
  {
    site: [['Search the Docs', '/', 'search'], ['New Project', 'mod+shift+p', 'plus'], ['Go to Inbox', 'g i', 'mail'], ['Go to Settings', 'g s', 'settings'], ['Switch Theme', 'mod+j', 'moon']].map(([title, shortcut, icon]) => ({ title, shortcut, icon, href: '/' + title.split(' ').pop().toLowerCase() })),
    item: 0, preview: true, rows: 10, first: 'Search the Docs', shows: ['g i', 'mod+j'],
  },
]
