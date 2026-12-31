// Up to 64 characters before the @. A quote around an address is not part of it.
const EMAIL = /[\p{L}\p{N}_%+-](?:[\p{L}\p{N}._%+'-]{0,62}[\p{L}\p{N}_%+-])?@(?:[\p{L}\p{N}-]+\.)+(?:xn--[a-z\d-]+|\p{L}{2,})/giu

function find(text) {
  // Undo “name [at] site (dot) com”.
  const clear = text.replace(/\s{0,9}[[({]\s*at\s*[\])}]\s*/gi, '@').replace(/\s{0,9}[[({]\s*dot\s*[\])}]\s*/gi, '.')
  const found = new Map((clear.match(EMAIL) ?? []).map((e) => [e.toLowerCase(), e]))
  return [...found.values()]
}

/** What the page says, and where its mail links go. */
const page = () => [document.body.innerText, ...[...document.links].filter((a) => a.protocol === 'mailto:').map((a) => decodeURIComponent(a.pathname))].join('\n')

export default {
  id: 'extract-emails',
  title: 'Extract Emails',
  about: 'Pull every email address out of a text or this page.',
  icon: 'mail',
  tags: ['Text'],
  items: [
    {
      title: 'Extract Email Addresses',
      keywords: ['find', 'emails', 'contacts', 'collect', 'mailto'],
      run: ({ selection }) => ({
        title: 'Extract Emails',
        button: 'Find Addresses',
        form: [{ name: 'text', label: 'Text', type: 'textarea', value: selection, optional: true, help: 'Leave it empty to search this page.' }],
        submit({ text }) {
          const all = find(text || page())
          if (!all.length) throw new Error(`There is no email address ${text ? 'in this text' : 'on this page'}`)
          return {
            title: 'Email Addresses',
            placeholder: 'Find an address',
            list: [
              { title: all.length > 1 ? `Copy All ${all.length} Addresses` : 'Copy the Only Address', icon: 'copy', copy: all.join(', ') },
              ...all.map((e) => ({ title: e, icon: 'mail', copy: e, actions: [{ title: 'Write an Email', icon: 'mail', run: (ctx) => ctx.go('mailto:' + e) }] })),
            ],
          }
        },
      }),
    },
  ],
}

export const demo = 'extract emails'
const text = 'Ana <ana.b+x@mail.example.com>, ANA.B+X@mail.example.com; "o\'neil@site.example." jörg@bücher.example, me [at] site (dot) example, @nobody, a@b'
export const tests = /* @__PURE__ */ (() => [
  { item: 0, submit: { text: 'Hi team, write to sales@tea.example or support@tea.example. Invoices: Billing <billing@tea.example>, press (at) tea (dot) example' }, rows: 5, first: 'Copy All 4 Addresses', shows: 'press@tea.example', preview: true },
  { item: 0, submit: { text }, rows: 5, shows: ['Copy All 4', "o'neil@site.example", 'jörg@bücher.example'], then: { pick: 0, copies: "ANA.B+X@mail.example.com, o'neil@site.example, jörg@bücher.example, me@site.example" } },
  { item: 0, submit: { text }, then: { select: 'me@', action: 'Write', opens: 'mailto:me@site.example' } },
  { item: 0, submit: { text: 'nothing @here' }, fails: 'no email address in this text' },
  { html: '<p>Write to a@b.example</p><a href="mailto:c%2B1@d.example?subject=Hi">Mail</a>', item: 0, submit: {}, rows: 3, shows: ['a@b.example', 'c+1@d.example'] },
  { item: 0, submit: {}, fails: 'on this page' },
  { name: 'quotes and encoded domains', item: 0, submit: { text: "'a@b.example' c@d.xn--p1ai" }, then: { pick: 0, copies: 'a@b.example, c@d.xn--p1ai' } },
  { selection: 'x@y.example', item: 0, submit: {}, first: 'Copy the Only Address' },
])()
