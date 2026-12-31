/** Scroll to an element and outline it for a moment. */
const show = (el) => {
  el.scrollIntoView({ block: 'center', behavior: 'smooth' })
  el.animate?.([{ outline: '4px solid #f43f5e', outlineOffset: '4px' }, { outline: '4px solid #f43f5e00', outlineOffset: '4px' }], 3000)
}

const text = (el) => el.textContent.replace(/\s+/g, ' ').trim()

const NAMES = { banner: 'Header', navigation: 'Navigation', main: 'Main content', complementary: 'Aside', contentinfo: 'Footer', region: 'Region', form: 'Form', search: 'Search' }
const TAGS = { header: 'banner', nav: 'navigation', main: 'main', aside: 'complementary', footer: 'contentinfo', section: 'region', form: 'form', search: 'search' }

function landmarks() {
  const all = [...document.querySelectorAll(`${Object.keys(TAGS)}, [role]`)].flatMap((el) => {
    const label = (el.getAttribute('aria-labelledby')?.split(/\s+/).map((id) => document.getElementById(id)).filter(Boolean).map(text).join(' ') || el.getAttribute('aria-label') || el.title || '').trim()
    const role = el.getAttribute('role') || TAGS[el.localName]
    if (!NAMES[role] || el.checkVisibility?.() === false) return []
    // These count only for the whole page, or with a name.
    if (/^(banner|contentinfo)$/.test(role) && !el.hasAttribute('role') && el.parentElement.closest('article, aside, main, nav, section')) return []
    if (!label && (/^(region|form)$/.test(role) || (el.localName === 'aside' && !el.hasAttribute('role') && el.parentElement.closest('article, aside, nav, section')))) return []
    return { el, role, label }
  })
  const rows = all.map(({ el, role, label }, i) => {
    const same = all.filter((x) => x.role === role && x.label === label).length > 1
    return {
      id: String(i),
      title: NAMES[role] + (label && `: ${label}`),
      subtitle: !same ? '' : role === 'main' ? 'A page should have only one' : 'Another one has the same name. Give each an aria-label.',
      hint: `<${el.localName}>`,
      keywords: [role],
      icon: same ? 'alert' : 'check',
      run: () => show(el),
    }
  })
  if (!all.some((x) => x.role === 'main')) rows.unshift({ title: 'No main content marked', subtitle: 'Put what is unique to the page in a <main> element', icon: 'alert', copy: '<main></main>' })
  return rows
}

export default {
  id: 'page-landmarks',
  title: 'Page Landmarks',
  about: 'List the regions screen readers jump between, and what is wrong with them.',
  icon: 'map',
  tags: ['Page'],
  items: [
    {
      title: 'Landmarks on This Page',
      keywords: ['regions', 'main', 'nav', 'aria', 'roles', 'accessibility', 'a11y', 'screen reader', 'audit'],
      run: () => ({ title: 'Page Landmarks', empty: 'No landmark matches', list: landmarks() }),
    },
  ],
}

export const demo = 'landmarks on this page'

const html = `<header>H</header><nav aria-label="Main">a</nav><nav>b</nav><div role="navigation">c</div>
<main><header>Not one</header><article><aside>Not one</aside></article><section>Not one</section><section aria-labelledby="t"><h2 id="t">Latest
  news</h2></section><form>Not one</form></main><footer>F</footer>`
export const tests = [
  {
    html,
    before: ({ window }) => void (window.Element.prototype.scrollIntoView = function () { this.seen = true }),
    item: 0,
    rows: 7,
    first: 'Header',
    shows: ['Navigation: Main\n<nav>', 'Navigation\nAnother one has the same name', '<div>', 'Main content\n<main>', 'Region: Latest news', 'Footer'],
    then: { pick: 'Footer', closed: true, check: ({ document }) => document.querySelector('footer').seen },
  },
  { html: '<p>x</p>', item: 0, rows: 1, first: 'No main content marked', then: { pick: 0, copies: '<main></main>' } },
  { html: '<main>1</main><main>2</main>', item: 0, rows: 2, shows: 'should have only one' },
]
