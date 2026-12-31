const icon = (color) => `<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="${color}" stroke="#8888"/></svg>`

export default {
  id: 'color-picker',
  title: 'Color Picker',
  about: 'Pick any color on your screen and copy its hex code.',
  icon: 'target',
  tags: ['Design'],
  items: [
    {
      title: 'Pick Color from Screen',
      keywords: ['eyedropper', 'pipette', 'dropper', 'sample', 'hex', 'colour'],
      async run({ store, close }) {
        if (!self.EyeDropper) throw new Error('This browser has no color picker. Chrome, Edge and Opera on a computer do.')
        // The open bar darkens the page, and with it the colors.
        close()
        const picked = await new EyeDropper().open().catch(() => {})
        // Escape leaves the picker without a color.
        if (!picked) return false
        const color = picked.sRGBHex
        store.set('picked', [color, ...(store.get('picked') ?? []).filter((c) => c !== color)].slice(0, 30))
        return { copy: color, toast: `Copied ${color}` }
      },
    },
    {
      title: 'Picked Colors',
      icon: 'history',
      keywords: ['eyedropper', 'recent', 'history', 'colour'],
      quiet: true,
      run({ store }) {
        const view = () => ({
          title: 'Picked Colors',
          empty: 'Colors you pick from the screen are kept here',
          list: (store.get('picked') ?? []).map((color) => ({ title: color, icon: icon(color), copy: color })),
          actions: [
            {
              title: 'Clear List',
              icon: 'trash',
              danger: true,
              run(ctx) {
                store.set('picked')
                ctx.render(view())
                return false
              },
            },
          ],
        })
        return view()
      },
    },
  ],
}

export const demo = 'pick color from screen'

const dropper = (open) => ({ window }) => Object.assign(window, { EyeDropper: class { open = open } })
export const tests = [
  { item: 0, fails: 'no color picker' },
  { before: /* @__PURE__ */ dropper(async () => ({ sRGBHex: '#22d3ee' })), store: { picked: ['#ff0000', '#22d3ee'] }, item: 0, closed: true, copies: '#22d3ee', shows: 'Copied #22d3ee', stores: { picked: ['#22d3ee', '#ff0000'] } },
  { before: /* @__PURE__ */ dropper(async () => { throw new Error('canceled') }), item: 0, returns: false, stores: { picked: undefined } },
  { item: 1, rows: 0, shows: 'are kept here' },
  { store: { picked: ['#ff0000', '#22d3ee'] }, item: 1, rows: 2, then: [{ pick: 1, copies: '#22d3ee' }] },
  { store: { picked: ['#ff0000'] }, item: 1, action: 'Clear List', rows: 0, stores: { picked: undefined } },
  { store: { picked: ['#ff6b35', '#f7c59f', '#2ec4b6', '#1a659e', '#004e89'] }, item: 1, rows: 5, first: '#ff6b35', preview: true },
]
