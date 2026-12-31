/** Scroll to an element and outline it for a moment. */
const show = (el) => {
  el.scrollIntoView({ block: 'center', behavior: 'smooth' })
  el.animate?.([{ outline: '4px solid #f43f5e', outlineOffset: '4px' }, { outline: '4px solid #f43f5e00', outlineOffset: '4px' }], 3000)
}

/** Images that a screen reader can't describe. An empty alt is right for decoration, so it is fine. */
function problems() {
  return [...document.querySelectorAll('img, [role=img], input[type=image], area[href]')].flatMap((el) => {
    // An area of an image map is never drawn itself.
    if (el.closest('[aria-hidden=true]') || /^(none|presentation)$/.test(el.getAttribute('role')) || (el.localName !== 'area' && el.checkVisibility?.() === false)) return []
    const button = el.closest('a, button')
    const alt = el.getAttribute('alt')
    const file = (el.getAttribute('src') || '').split(/[?#]/)[0].split('/').pop().slice(0, 100)
    const named = ['aria-label', 'aria-labelledby', 'title'].some((name) => el.getAttribute(name)?.trim()) || el.querySelector('title')
    const why =
      alt?.trim() && (/\.(jpe?g|png|gif|webp|avif|svg)$/i.test(alt.trim()) || alt === file)
        ? 'The description is only a file name'
        : alt?.trim() || named
          ? ''
          : el.localName === 'img' && alt === ''
            ? button && !button.textContent.trim() && !button.matches('[aria-label], [aria-labelledby], [title]') && ![...button.querySelectorAll('img')].some((i) => i.alt.trim()) && 'Empty alt, but it is all that this link or button has'
            : 'No alt text'
    return why ? { el, why, file: file || el.localName } : []
  })
}

export default {
  id: 'images-missing-alt',
  title: 'Missing Alt Text',
  about: 'Find images that screen readers can’t describe.',
  icon: 'eye-off',
  tags: ['Page'],
  items: [
    {
      title: 'Find Images without Alt Text',
      keywords: ['accessibility', 'a11y', 'alternative text', 'screen reader', 'wcag', 'audit', 'missing'],
      run() {
        const all = problems()
        if (!all.length) return { toast: document.querySelector('img, [role=img], input[type=image]') ? 'Every image has alt text or is marked as decoration' : 'This page has no images' }
        return {
          title: 'Missing Alt Text',
          empty: 'No image matches',
          list: all.map(({ el, why, file }, i) => ({ id: String(i), title: file, subtitle: why, icon: 'alert', run: () => show(el) })),
        }
      },
    },
  ],
}

export const demo = 'images without alt text'

const html = `<img src="/a/hero.jpg?x=1"><img src="ok.png" alt="A cat"><img src="line.png" alt=""><img src="b.png" alt="IMG_1.PNG">
<a href="/"><img src="logo.svg" alt=""></a><a href="/"><img src="fine.svg" alt=""> Home</a><img src="l.png" aria-label="Lion"><div aria-hidden="true"><img src="h.png"></div>
<img src="p.png" role="presentation"><span role="img"></span><svg role="img"><title>Fox</title></svg><input type="image" src="go.png" alt="">`
export const tests = [
  {
    html,
    before: ({ window }) => void (window.Element.prototype.scrollIntoView = function () { this.seen = true }),
    item: 0,
    rows: 5,
    first: 'hero.jpg',
    shows: ['hero.jpg\nNo alt text', 'b.png\nThe description is only a file name', 'logo.svg\nEmpty alt', 'span\nNo alt text', 'go.png\nNo alt text'],
    then: { pick: 'b.png', closed: true, check: ({ document }) => document.querySelector('[src="b.png"]').seen },
  },
  { html: '<a href="/"><img src="a.png" alt="Home"><img src="b.png" alt=""></a><button title="Close"><img src="x.png" alt=""></button>', item: 0, shows: 'Every image has alt text' },
  { html: '<img src="a.png" alt="A">', item: 0, shows: 'Every image has alt text' },
  { item: 0, shows: 'no images' },
  {
    html: '<a href="/"><img src="/img/logo.svg" alt=""></a><img src="/img/hero.jpg"><img src="/img/team-photo.jpg" alt="IMG_2041.JPG"><img src="/img/sales-chart.png"><img src="/img/cat.jpg" alt="A cat on a sofa"><input type="image" src="/img/search.png">',
    item: 0, preview: true, rows: 5, first: 'logo.svg', shows: ['team-photo.jpg\nThe description is only a file name', 'sales-chart.png\nNo alt text'],
  },
]
