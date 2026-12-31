const BULLET = /^(?:[-*•◦▪–]|\d{1,3}[.)])\s/

function clean(text, join) {
  const lines = text
    .replace(/[\ufb00-\ufb06]/g, (c) => c.normalize('NFKC')) // ligatures such as ﬁ
    .replace(/[\xad\u200b\ufeff]/g, '')
    .split(/\r\n?|[\n\f\u2028\u2029]/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
  if (!join) return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim()

  const longest = lines.reduce((n, l) => Math.max(n, l.length), 0)
  let out = ''
  lines.forEach((line, i) => {
    const last = lines[i - 1] ?? ''
    // A short line that ends a sentence ends the paragraph too.
    const end = /[.!?:]["”’)]?$/.test(last) && last.length < longest * 0.75
    if (!line) return
    if (!last) out += (out && '\n\n') + line
    else if (end || BULLET.test(line)) out += '\n' + line
    // Names such as Anglo-Saxon keep their dash.
    else if (/\p{L}-$/u.test(last)) out = (/^\p{Ll}/u.test(line) ? out.slice(0, -1) : out) + line
    else out += ' ' + line
  })
  return out
}

export default {
  id: 'clean-text',
  title: 'Clean Pasted Text',
  about: 'Fix text copied from a PDF or email: line breaks, split words and extra spaces.',
  icon: 'sparkles',
  tags: ['Text'],
  items: [
    {
      title: 'Clean Up Pasted Text',
      keywords: ['pdf', 'remove line breaks', 'unwrap', 'hyphenation', 'extra spaces', 'double spaces', 'blank lines', 'trim', 'whitespace'],
      run: ({ selection }) => ({
        title: 'Clean Up Text',
        button: 'Copy Clean Text',
        form: [
          { name: 'text', label: 'Text', type: 'textarea', value: selection },
          { name: 'join', label: 'Join lines into paragraphs', type: 'checkbox', value: true, help: 'Also joins words split at a line end, such as “exam-” and “ple”.' },
        ],
        submit: ({ text, join }) => ({ copy: clean(text, join), toast: 'Clean text copied' }),
      }),
    },
  ],
}

export const demo = 'clean pasted text'
const cleans = (name, text, copies, join = true) => ({ name, item: 0, submit: { text, join }, copies })
export const tests = /* @__PURE__ */ (() => [
  cleans('PDF lines', 'This is an exam-\nple of  text from\u00a0a\nPDF ﬁle.\n\n\n\nNew part\nhere.', 'This is an example of text from a PDF file.\n\nNew part here.'),
  cleans('paragraphs without blank lines', 'A long first line of the paragraph\nends here.\nThe second paragraph starts now', 'A long first line of the paragraph ends here.\nThe second paragraph starts now'),
  cleans('bullets', 'Buy these things today\n• eggs and\nmilk\n2. bread', 'Buy these things today\n• eggs and milk\n2. bread'),
  cleans('names keep their dash', 'the Anglo-\nSaxon', 'the Anglo-Saxon'),
  cleans('spaces only', ' a  b \n\n\n\n c\td', 'a b\n\nc d', false),
  { selection: 'a\nb', item: 0, submit: {}, copies: 'a b', shows: 'Clean text copied' },
  { item: 0, submit: {}, shows: 'Required' },
])()
