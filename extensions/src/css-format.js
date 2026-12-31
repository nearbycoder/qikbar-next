function format(css, indent) {
  let out = ''
  let depth = 0
  let part = ''
  let parens = 0
  const line = (text) => {
    out += indent.repeat(depth) + text + '\n'
  }
  const flush = (end) => {
    const text = part.trim()
    part = ''
    if (!text && end !== '{') return
    if (end === '{') {
      if (out && !/\{\n$|\*\/\n$/.test(out)) out += '\n'
      // One selector per line.
      line(`${text.replaceAll(',\n', text[0] === '@' ? ', ' : `,\n${indent.repeat(depth)}`)} {`.trim())
    } else line(text.replaceAll(',\n', ', ').replace(/^([\w-]+)\s*:\s*/, '$1: ') + ';')
  }
  // Strings, addresses, comments, then one character at a time.
  for (const [token] of css.matchAll(/"(?:\\[^]|[^"\\])*"|'(?:\\[^]|[^'\\])*'|url\(\s*[^"'\s)][^)]*\)|\/\*[^]*?\*\/|\\[^]|[^]/gi)) {
    if (token.startsWith('/*') && !part.trim()) line(token)
    else if (parens || !/[{};]/.test(token) || token[1]) {
      if (token === ',' && !parens) part = part.trimEnd() + ',\n'
      else if (/\S/.test(token)) part += token
      else if (/\S$/.test(part)) part += ' '
      if (token === '(') parens++
      if (token === ')' && parens) parens--
    } else {
      flush(token)
      if (token === '{') depth++
      if (token === '}') {
        if (!depth) throw new Error('There is a } without a {')
        depth--
        line('}')
      }
    }
  }
  flush()
  if (depth) throw new Error(`${depth} { without a }`)
  return out.trim()
}

export default {
  id: 'css-format',
  title: 'CSS Formatter',
  about: 'Turn minified or messy CSS into one declaration per line.',
  icon: 'code',
  tags: ['Developer'],
  items: [
    {
      title: 'Format CSS',
      keywords: ['pretty', 'beautify', 'indent', 'unminify', 'stylesheet'],
      run: ({ selection }) => ({
        title: 'Format CSS',
        button: 'Format',
        form: [
          { name: 'css', label: 'CSS', type: 'textarea', value: selection },
          { name: 'indent', label: 'Indent', type: 'select', value: '2 spaces', options: ['2 spaces', '4 spaces', 'Tab'] },
        ],
        submit({ css, indent }) {
          const copy = format(css, ' '.repeat(parseInt(indent)) || '\t')
          return { title: 'Formatted CSS', detail: `~~~~css\n${copy}\n~~~~`, copy }
        },
      }),
    },
  ],
}

export const demo = 'format css'

const css = (css, copies, indent = '2 spaces', preview) => ({ item: 0, then: [{ submit: { css, indent } }, { enter: true, copies, preview }] })
export const tests = [
  css('.card{padding:16px;border-radius:12px;background:#fff}.card h2{margin:0;font-size:20px}@media (max-width:600px){.card{padding:12px}}', '.card {\n  padding: 16px;\n  border-radius: 12px;\n  background: #fff;\n}\n\n.card h2 {\n  margin: 0;\n  font-size: 20px;\n}\n\n@media (max-width:600px) {\n  .card {\n    padding: 12px;\n  }\n}', '2 spaces', true),
  css('a,b:is(i,u){color:red;margin:0 auto}c{top:0}', 'a,\nb:is(i,u) {\n  color: red;\n  margin: 0 auto;\n}\n\nc {\n  top: 0;\n}'),
  css('@media (min-width:40em){a{b:c}}', '@media (min-width:40em) {\n\ta {\n\t\tb: c;\n\t}\n}', 'Tab'),
  css('/* x */a:hover{background:url(data:image/png;base64,AA==);content:"};"}', '/* x */\na:hover {\n  background: url(data:image/png;base64,AA==);\n  content: "};";\n}'),
  css('@import "a.css";:root{--x:  1px}', '@import "a.css";\n\n:root {\n  --x: 1px;\n}'),
  css('a[x="1,2"] , b\n  c{content:"a  b";font:1em a,b}', 'a[x="1,2"],\nb c {\n  content: "a  b";\n  font: 1em a, b;\n}'),
  { item: 0, submit: { css: 'a{b:c' }, fails: '1 { without a }' },
  { item: 0, submit: { css: 'a{b:c}}' }, fails: 'a } without a {' },
]
