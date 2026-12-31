/** Scroll to an element and outline it for a moment. */
const show = (el) => {
  el.scrollIntoView({ block: 'center', behavior: 'smooth' })
  el.animate?.([{ outline: '4px solid #f43f5e', outlineOffset: '4px' }, { outline: '4px solid #f43f5e00', outlineOffset: '4px' }], 3000)
}

const text = (el) => (el.textContent + [...el.querySelectorAll('img')].map((i) => i.alt).join(' ')).replace(/\s+/g, ' ').trim()

/** Fields that have no name for screen readers and voice control. */
function problems() {
  return [...document.querySelectorAll('input, select, textarea')].flatMap((el) => {
    if (/^(hidden|submit|reset|button|image)$/.test(el.type) || el.checkVisibility?.() === false) return []
    const labels = [...(el.labels ?? []), ...(el.getAttribute('aria-labelledby') ?? '').split(/\s+/).map((id) => id && document.getElementById(id))].filter(Boolean)
    // A label may hold the field itself, whose options are not a name.
    if (labels.some((l) => text(l) !== (l.contains(el) ? text(el) : '')) || el.getAttribute('aria-label')?.trim() || el.title.trim()) return []
    return {
      el,
      title: el.name || el.id || el.placeholder || 'Field without a name',
      subtitle: el.placeholder ? `Only a placeholder, “${el.placeholder}”, which is gone once people type` : labels[0] ? 'Its label is empty' : 'No label',
      hint: el.localName === 'input' ? el.type : el.localName,
    }
  })
}

export default {
  id: 'page-forms',
  title: 'Form Labels',
  about: 'Find form fields without a label.',
  icon: 'edit',
  tags: ['Page'],
  items: [
    {
      title: 'Find Fields without Labels',
      keywords: ['form', 'input', 'accessibility', 'a11y', 'label', 'screen reader', 'wcag', 'audit', 'placeholder'],
      run() {
        const all = problems()
        if (!all.length) return { toast: document.querySelector('input, select, textarea') ? 'Every field has a label' : 'This page has no form fields' }
        return {
          title: 'Form Labels',
          empty: 'No field matches',
          list: all.map(({ el, ...row }, i) => ({
            ...row,
            id: String(i),
            icon: 'alert',
            run() {
              show(el)
              el.focus({ preventScroll: true })
            },
            actions: [{ title: 'Copy Label Tag', icon: 'code', run: () => ({ copy: `<label for="${el.id || 'field-id'}">${el.placeholder?.replace(/[&<]/g, (c) => `&#${c.charCodeAt()};`) || 'Label'}</label>` }) }],
          })),
        }
      },
    },
  ],
}

export const demo = 'fields without labels'

const html = `<label for="a">Name</label><input id="a"><label>Mail <input name="mail"></label><input name="q" placeholder="Search"><input type="hidden" name="h"><input type="submit">
<label><select name="size"><option>S</option></select></label><textarea id="t"></textarea><input aria-label="Code"><b id="l">City</b><input aria-labelledby="l"><input type="checkbox">`
export const tests = [
  {
    html: '<input name="email" type="email" placeholder="Email address"><input name="phone" type="tel" placeholder="Phone number"><label><select name="country"><option>Portugal</option></select></label><textarea name="message"></textarea><input name="newsletter" type="checkbox">',
    item: 0, rows: 5, first: 'email', shows: ['Only a placeholder, “Phone number”', 'country\nIts label is empty\nselect', 'newsletter\nNo label\ncheckbox'], then: { action: 'Label Tag', preview: true, copies: '<label for="field-id">Email address</label>' },
  },
  {
    html,
    before: ({ window }) => void (window.Element.prototype.scrollIntoView = function () { this.seen = true }),
    item: 0,
    rows: 4,
    first: 'q',
    shows: ['Only a placeholder, “Search”', 'size\nIts label is empty\nselect', 't\nNo label\ntextarea', 'Field without a name\nNo label\ncheckbox'],
    then: { pick: 'q', closed: true, check: ({ document }) => document.querySelector('[name=q]').seen },
  },
  { html, item: 0, select: 'q', action: 'Label Tag', copies: '<label for="field-id">Search</label>' },
  { html: '<input title="Code"><label><img alt="Search"><input></label>', item: 0, shows: 'Every field has a label' },
  { item: 0, shows: 'no form fields' },
]
