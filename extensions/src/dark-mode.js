// A class such as dark, theme-dark or dark-theme.
const CLASS = /(?<!\S)((?:theme|mode)-)?(dark|light)((?:-(?:theme|mode))?)(?!\S)/
const root = () => document.documentElement
const dark = () => {
  const set = root().dataset.theme || root().dataset.bsTheme || root().className.match(CLASS)?.[2]
  return set ? set === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
}

/** Covers the common ways a page picks its colors: `data-theme`, `data-bs-theme`, a class such as `dark` or `theme-dark`, and `color-scheme`. */
function apply(mode) {
  const el = root()
  for (const key of ['theme', 'bsTheme']) if (el.dataset[key]) el.dataset[key] = mode
  el.className = el.className.replace(RegExp(CLASS, 'g'), (_, before = '', old, after) => before + mode + after)
  el.classList.toggle('dark', mode === 'dark')
  el.classList.toggle('light', mode === 'light')
  el.style.colorScheme = mode
}

export default {
  id: 'dark-mode',
  title: 'Dark Mode',
  about: 'Switch a page between light and dark. Your choice is remembered.',
  icon: 'moon',
  tags: ['Page'],
  items: [
    {
      title: 'Toggle Dark Mode',
      keywords: ['theme', 'light', 'night', 'appearance'],
      run({ store }) {
        const mode = dark() ? 'light' : 'dark'
        apply(mode)
        store.set('mode', mode)
        return { toast: mode === 'dark' ? 'Dark mode on' : 'Dark mode off' }
      },
    },
  ],
  setup({ store }) {
    const mode = store.get('mode')
    if (mode) apply(mode)
  },
}

export const demo = 'dark mode'

const theme = ({ document }) => void (document.documentElement.dataset.theme = 'dark')
export const tests = [
  {
    item: 0,
    shows: 'Dark mode on',
    stores: { mode: 'dark' },
    check: ({ document }) => document.documentElement.classList.contains('dark'),
    then: { item: 0, shows: 'Dark mode off', stores: { mode: 'light' }, check: ({ document }) => document.documentElement.className === 'light' },
  },
  { before: theme, item: 0, check: ({ document }) => document.documentElement.dataset.theme === 'light' },
  {
    name: 'Bootstrap and other class names',
    before: ({ document }) => {
      document.documentElement.dataset.bsTheme = 'dark'
      document.documentElement.className = 'js theme-dark'
    },
    item: 0,
    shows: 'Dark mode off',
    check: ({ document: { documentElement: el } }) => el.dataset.bsTheme === 'light' && el.className === 'js theme-light light',
    then: { item: 0, shows: 'Dark mode on', check: ({ document }) => document.documentElement.className === 'js theme-dark dark' },
  },
  { store: { mode: 'dark' }, check: ({ document }) => document.documentElement.style.colorScheme === 'dark' },
]
