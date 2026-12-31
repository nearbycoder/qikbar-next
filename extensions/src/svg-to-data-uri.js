function uri(text) {
  let svg = text.trim().replace(/^<\?xml[^]*?\?>|<!--[^]*?-->|<!DOCTYPE[^>]*>/g, '').trim()
  if (!/^<svg[\s>]/.test(svg)) throw new Error('Paste SVG code that starts with <svg')
  if (!/<\/svg>$/.test(svg)) throw new Error('The end, </svg>, is missing')
  // Outside of HTML an SVG shows only with its namespace.
  if (!/^<svg[^>]*\sxmlns=/.test(svg)) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')
  svg = svg.replace(/>\s+</g, (gap) => (/<text/.test(svg) ? gap : '><')).replace(/\s+/g, ' ')
  // Single quotes need no code, so the result fits in double quotes.
  if (!svg.includes("'")) svg = svg.replaceAll('"', "'")
  const short = 'data:image/svg+xml,' + svg.replace(/[%#&<>"{}|\\^`\x7f-\uffff]+/g, encodeURIComponent)
  const base64 = 'data:image/svg+xml;base64,' + btoa(Array.from(new TextEncoder().encode(svg), (b) => String.fromCharCode(b)).join(''))
  return { short, base64 }
}

export default {
  id: 'svg-to-data-uri',
  title: 'SVG to Data URI',
  about: 'Put an SVG into CSS or HTML without a file. Shorter than Base64.',
  icon: 'image',
  tags: ['Design'],
  items: [
    {
      title: 'Convert SVG to Data URI',
      keywords: ['css', 'background', 'inline', 'url', 'icon'],
      run: ({ selection }) => ({
        title: 'SVG to Data URI',
        button: 'Convert',
        form: [{ name: 'svg', label: 'SVG code', type: 'textarea', value: selection, placeholder: '<svg viewBox="0 0 24 24">…</svg>' }],
        submit({ svg }) {
          const { short, base64 } = uri(svg)
          const rows = {
            'CSS background': `background-image: url("${short}");`,
            'CSS mask': `mask: url("${short}") center / contain no-repeat;`,
            'Data URI': short,
            'HTML image': `<img src="${short}" alt="">`,
            'Data URI in Base64': base64,
          }
          return {
            title: 'Data URI',
            list: Object.entries(rows).map(([title, copy]) => ({ title, subtitle: copy.slice(0, 40), hint: `${copy.length.toLocaleString()} B`, icon: short, copy })),
          }
        },
      }),
    },
  ],
}

export const demo = 'svg to data uri'
export const tests = [
  { item: 0, submit: { svg: '<svg viewBox="0 0 24 24"><path fill="#e11d48" d="M12 21S3 15 3 9a4.5 4.5 0 0 1 9-2 4.5 4.5 0 0 1 9 2c0 6-9 12-9 12z"/></svg>' }, rows: 5, first: 'CSS background', preview: true },
  {
    item: 0,
    submit: { svg: '<?xml version="1.0"?>\n<svg viewBox="0 0 9 9">\n  <path fill="#f00" d="M0 0h9"/>\n</svg>' },
    rows: 5,
    then: { pick: 'CSS background', copies: `background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 9 9'%3E%3Cpath fill='%23f00' d='M0 0h9'/%3E%3C/svg%3E");` },
  },
  { item: 0, submit: { svg: `<svg xmlns="http://www.w3.org/2000/svg"><text>it's 5%</text></svg>` }, then: { pick: 2, copies: `data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22%3E%3Ctext%3Eit's 5%25%3C/text%3E%3C/svg%3E` } },
  // HTML turns &amp; in an attribute into &, which would break the SVG.
  { item: 0, submit: { svg: '<svg xmlns="http://www.w3.org/2000/svg"><text>A &amp; B</text></svg>' }, then: { pick: 'HTML image', copies: /A %26amp; B/ } },
  { item: 0, submit: { svg: '<svg xmlns="http://www.w3.org/2000/svg"></svg>' }, then: { pick: 'Base64', copies: (u) => atob(u.split(',')[1]) === "<svg xmlns='http://www.w3.org/2000/svg'></svg>" } },
  { item: 0, submit: { svg: '<div></div>' }, fails: 'starts with <svg' },
  { item: 0, submit: { svg: '<svg><path/>' }, fails: '</svg>, is missing' },
]
