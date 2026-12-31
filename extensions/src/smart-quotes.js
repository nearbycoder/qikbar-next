const curl = (text) =>
  text
    .replace(/(\d)'(\s?\d+(?:\.\d+)?)"/g, '$1′$2″') // feet and inches
    .replace(/(^|[\s([{<—–/“‘])('?)"/gm, '$1$2“')
    .replace(/(^|[\s([{<—–/“])'(?=“)/gm, '$1‘')
    .replace(/(^|[\s([{<—–/“])'(?!(?:\d\ds?|tis|twas|til|cause|em|n)\b)/gim, '$1‘')
    .replace(/(^|\s)“'/g, '$1“‘')
    .replaceAll('"', '”')
    .replaceAll("'", '’')

const straighten = (text) => text.replace(/[“”„‟″]/g, '"').replace(/[‘’‚‛′]/g, "'")

export default {
  id: 'smart-quotes',
  title: 'Smart Quotes',
  about: 'Turn straight quotes and apostrophes into curly ones, or back.',
  icon: 'quote',
  tags: ['Text'],
  items: [
    {
      title: 'Convert Quotes',
      keywords: ['smart quotes', 'curly', 'straight', 'apostrophe', 'typography', 'typographic', 'dashes', 'ellipsis'],
      run: ({ selection }) => ({
        title: 'Convert Quotes',
        button: 'Copy Text',
        form: [
          { name: 'text', label: 'Text', type: 'textarea', value: selection, help: 'For prose. Quotes in code must stay straight.' },
          { name: 'to', label: 'Turn quotes into', type: 'select', options: ['Curly “ ”', 'Straight " "'], value: /[“”‘’]/.test(selection) ? 'Straight " "' : 'Curly “ ”' },
          { name: 'more', label: 'Also dashes and dots', type: 'checkbox', help: '-- and — , ... and …' },
        ],
        submit({ text, to, more }) {
          if (to[0] === 'C') {
            if (more) text = text.replace(/(?<!-)---?(?!-)/g, '—').replace(/(?<!\.)\.\.\.(?!\.)/g, '…')
            return { copy: curl(text), toast: 'Copied with curly quotes' }
          }
          if (more) text = text.replaceAll('—', '--').replaceAll('–', '-').replaceAll('…', '...')
          return { copy: straighten(text), toast: 'Copied with straight quotes' }
        },
      }),
    },
  ],
}

export const demo = 'smart quotes'
const curls = (text, copies, more = false) => ({ name: text, item: 0, submit: { text, to: 'Curly “ ”', more }, copies })
export const tests = /* @__PURE__ */ (() => [
  curls('"It\'s \'fine\'," she said.', '“It’s ‘fine’,” she said.'),
  curls('("a")\n\'b\' the \'90s, rock \'n\' roll', '(“a”)\n‘b’ the ’90s, rock ’n’ roll'),
  curls('"\'Yes\' was it"', '“‘Yes’ was it”'),
  curls('He wrote \'"Hi" is short.\'', 'He wrote ‘“Hi” is short.’'),
  curls('He is 5\'10" tall', 'He is 5′10″ tall'),
  curls('Wait -- "what"... ----', 'Wait — “what”… ----', true),
  { selection: '“It’s” — ‘so’…', item: 0, submit: { more: true }, copies: '"It\'s" -- \'so\'...', shows: 'straight quotes' },
  { selection: 'a — “b”', item: 0, submit: {}, copies: 'a — "b"' },
  { item: 0, submit: {}, shows: 'Required' },
])()
