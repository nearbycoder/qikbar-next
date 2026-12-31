function minify(css) {
  const kept = []
  const out = css
    // Strings, addresses and /*! licenses */ stay as they are.
    .replace(/"(?:\\[^]|[^"\\])*"|'(?:\\[^]|[^'\\])*'|url\(\s*[^"'\s)][^)]*\)|\/\*[^]*?\*\/|\\[^]/gi, (text, at) => {
      if (!/^\/\*(?!!)/.test(text)) return `\0${kept.push(text) - 1}\0`
      return /[\w-]/.test(css[at - 1]) && /[\w-]/.test(css[at + text.length]) ? ' ' : ''
    })
    .replace(/\s+/g, ' ')
    .replace(/ ?([{};,>~]) ?/g, '$1')
    .replace(/([(:]) | (?=[)!])/g, '$1')
    // "color : red", but not "a :hover {}".
    .replace(/([{;][\w-]+) :(?=[^{}]*[;}])/g, '$1:')
    .replace(/(?<![\w.])0\.(?=\d)/g, '.')
    .replace(/;+(?=})/g, '')
  return out.trim().replace(/\0(\d+)\0/g, (_, i) => kept[i])
}

export default {
  id: 'css-minify',
  title: 'CSS Minifier',
  about: 'Strip comments and spaces from CSS and see how much smaller it gets.',
  icon: 'bolt',
  tags: ['Developer'],
  items: [
    {
      title: 'Minify CSS',
      keywords: ['compress', 'shrink', 'stylesheet', 'compact'],
      run: ({ selection }) => ({
        title: 'Minify CSS',
        button: 'Minify',
        form: [{ name: 'css', label: 'CSS', type: 'textarea', value: selection }],
        submit({ css }) {
          const copy = minify(css)
          const [before, after] = [css, copy].map((t) => new Blob([t]).size)
          return {
            title: 'Minified CSS',
            detail: `${before.toLocaleString()} → ${after.toLocaleString()} bytes, ${Math.round(100 - (after / before) * 100)}% smaller\n\n~~~~css\n${copy}\n~~~~`,
            copy,
          }
        },
      }),
    },
  ],
}

export const demo = 'minify css'

const css = (css, copies, preview) => ({ item: 0, then: [{ submit: { css } }, { enter: true, copies, preview }] })
export const tests = [
  css('/* note */\na , b > c {\n  color : red;\n  margin: 0.5em -0.25em;\n}\n', 'a,b>c{color:red;margin:.5em -.25em}'),
  css('a :hover { width: calc(100% - (2px + 1px)) !important; }', 'a :hover{width:calc(100% - (2px + 1px))!important}'),
  css('@media (min-width: 40em) and (hover) { a::before { content: "a  ;  /* b */"; } }', '@media (min-width:40em) and (hover){a::before{content:"a  ;  /* b */"}}'),
  css('/*! MIT */ a { background: url(data:image/png;base64,a/*b) ; }', '/*! MIT */ a{background:url(data:image/png;base64,a/*b)}'),
  css('.a { & :focus { color: red; } &.b { top: 10.5px } }', '.a{& :focus{color:red}&.b{top:10.5px}}'),
  { item: 0, submit: { css: 'a {  }' }, shows: ['6 → 3 bytes, 50% smaller', 'a{}'] },
  css(
    '/* Buttons */\n.button {\n  display: inline-block;\n  padding: 0.5em 1em;\n  border-radius: 6px;\n  color: white;\n  background: #2563eb;\n}\n\n.button:hover,\n.button:focus {\n  background: #1d4ed8;\n}\n\n@media (max-width: 40em) {\n  .button {\n    width: 100%;\n  }\n}\n',
    '.button{display:inline-block;padding:.5em 1em;border-radius:6px;color:white;background:#2563eb}.button:hover,.button:focus{background:#1d4ed8}@media (max-width:40em){.button{width:100%}}',
    true,
  ),
]
