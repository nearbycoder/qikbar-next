/** Scroll to an element and outline it for a moment. */
const show = (el) => {
  el.scrollIntoView({ block: 'center', behavior: 'smooth' })
  el.animate?.([{ outline: '4px solid #f43f5e', outlineOffset: '4px' }, { outline: '4px solid #f43f5e00', outlineOffset: '4px' }], 3000)
}

const text = (el) => el.textContent.replace(/\s+/g, ' ').trim()

/** What is wrong with the headings, in page order. */
function problems() {
  const all = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6, [role=heading]')].filter((el) => el.checkVisibility?.() !== false && !el.closest('[aria-hidden=true]'))
  let last = 0
  let first
  return all.flatMap((el) => {
    const level = +(el.getAttribute('aria-level') || el.localName[1]) || 2
    const title = text(el) || el.getAttribute('aria-label') || [...el.querySelectorAll('img, [aria-label]')].map((i) => i.alt || i.getAttribute('aria-label')).join(' ').trim()
    const why = []
    if (!title) why.push('This heading is empty')
    if (level > last + 1) why.push(last ? `Jumps from level ${last} to ${level}` : `The page starts at level ${level}, not 1`)
    if (level === 1 && first) why.push('Another level 1 heading')
    if (level === 1) first = true
    last = level
    return why.map((subtitle) => ({ el, title: title.slice(0, 120) || 'Empty heading', subtitle, hint: 'H' + level }))
  })
}

export default {
  id: 'page-headings-audit',
  title: 'Heading Check',
  about: 'Find skipped levels, empty headings and more than one main heading.',
  icon: 'hash',
  tags: ['Page'],
  items: [
    {
      title: 'Check Heading Levels',
      keywords: ['h1', 'h2', 'outline', 'hierarchy', 'accessibility', 'a11y', 'seo', 'audit', 'structure'],
      run() {
        const all = problems()
        if (!all.length) return { toast: document.querySelector('h1, h2, h3, h4, h5, h6') ? 'The headings are in good order' : 'This page has no headings' }
        return { title: 'Heading Check', empty: 'No problem matches', list: all.map(({ el, ...row }, i) => ({ ...row, id: String(i), icon: 'alert', run: () => show(el) })) }
      },
    },
  ],
}

export const demo = 'check heading levels'

const html = '<h2>Intro</h2><h1>Guide</h1><h2>One</h2><h4>Deep   part</h4><h2>Two</h2><h3> </h3><h1><img alt="Logo"></h1><h6 aria-hidden="true">x</h6>'
export const tests = [
  {
    html,
    before: ({ window }) => void (window.Element.prototype.scrollIntoView = function () { this.seen = true }),
    item: 0,
    rows: 4,
    shows: ['Intro\nThe page starts at level 2, not 1\nH2', 'Deep part\nJumps from level 2 to 4\nH4', 'Empty heading\nThis heading is empty\nH3', 'Logo\nAnother level 1 heading\nH1'],
    then: { pick: 'Deep', closed: true, check: ({ document }) => document.querySelector('h4').seen },
  },
  { html: '<h1>A</h1><h2>B</h2><h3>C</h3><h2><svg aria-label="D"></svg></h2>', item: 0, shows: 'in good order' },
  { item: 0, shows: 'no headings' },
  {
    html: '<h1>Pricing</h1><h3>Compare the plans</h3><h2>What our customers say</h2><h2></h2><h1>Common questions</h1><h2>Contact</h2><h4>Office hours</h4>',
    item: 0, rows: 4, first: 'Compare the plans', shows: 'Jumps from level 1 to 3', preview: true,
  },
]
