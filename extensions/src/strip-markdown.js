/** Steps that each remove one kind of mark. Code and escaped characters are set aside first, so they survive. */
const STEPS = [
  [/^ {0,3}\[[^\]]+\]:\s*\S.*$/gm, ''], // link definitions
  [/<(https?:[^>\s]+)>/g, '$1'],
  [/<!--[^]*?-->|<\/?[a-z][^<>]*>/gi, ''],
  [/^ {0,3}(?:([-*_])(?:[ \t]*\1){2,}|=+|-+)[ \t]*$/gm, ''], // rules and lines under headings
  [/^ {0,3}#{1,6}[ \t]+(.*?)[ \t#]*$/gm, '$1'],
  [/^(?: {0,3}>[ \t]?)+/gm, ''],
  [/^\|?[ \t:|-]*-[ \t:|-]*\|[ \t:|-]*$\n?/gm, ''], // the line below a table's head
  [/^\|[ \t]*(.*?)[ \t]*\|[ \t]*$/gm, (_, row) => row.replace(/[ \t]*\|[ \t]*/g, '\t')],
  [/^(\s*)[*+-][ \t]+(?:\[[ x]\][ \t]+)?/gim, '$1- '],
  [/!?\[((?:[^[\]]|\[[^\]]*\])*)\](?:\((?:[^()]|\([^)]*\))*\)|\[[^\]]*\])/g, '$1'],
  [/(\*\*|__|~~)(?=\S)(.*?\S)\1/g, '$2'],
  [/\*(?=\S)([^*\n]*[^*\s])\*/g, '$1'],
  [/(?<![\p{L}\p{N}])_(?=\S)([^_\n]*[^_\s])_(?![\p{L}\p{N}])/gu, '$1'],
  [/[ \t]+$|\n(?=\n\n)/gm, ''],
]

function strip(text) {
  const kept = []
  const keep = (_, fence, block, tick, code, escaped) => `\0${kept.push(fence ? block : (escaped ?? code.trim())) - 1}\0`
  text = text.replace(/\r\n?/g, '\n').replace(/^[ \t]*(```+|~~~+).*\n([^]*?)\n?[ \t]*\1[ \t]*$|(`+)([^`]+)\3|\\([!-/:-@[-`{-~])/gm, keep)
  for (const [from, to] of STEPS) text = text.replace(from, to)
  return text.replace(/\0(\d+)\0/g, (_, i) => kept[i]).trim()
}

export default {
  id: 'strip-markdown',
  title: 'Markdown to Text',
  about: 'Remove Markdown marks and keep the text.',
  icon: 'text',
  tags: ['Text'],
  items: [
    {
      title: 'Strip Markdown',
      keywords: ['remove', 'plain text', 'md'],
      run: ({ selection }) => ({
        title: 'Markdown to Text',
        button: 'Copy',
        form: [{ name: 'text', label: 'Markdown', type: 'textarea', value: selection }],
        submit: ({ text }) => ({ copy: strip(text) }),
      }),
    },
  ],
}

export const demo = 'strip markdown'
const strips = (text, copies) => ({ name: text.slice(0, 20), item: 0, submit: { text }, copies })
export const tests = /* @__PURE__ */ (() => [
  strips(
    '# Title #\n\nSome **bold *and* italic** _text_ with `a * b * c` and snake_case_name.\n\n\n> quoted\n> [link](https://a.example/b_(c) "t")\n\n---\n* [x] done\n  + sub\n1. one',
    'Title\n\nSome bold and italic text with a * b * c and snake_case_name.\n\nquoted\nlink\n\n- done\n  - sub\n1. one',
  ),
  strips('```js\nconst a = **1**\n```\nafter', 'const a = **1**\nafter'),
  strips('| a | b |\n| --- | :-: |\n| **1** | 2 |', 'a\tb\n1\t2'),
  strips('![logo](x.png) 2 * 3 * 4 \\*not\\* <b>x</b> ~~old~~ [ref][1]\n\n[1]: https://a.example', 'logo 2 * 3 * 4 *not* x old ref'),
  strips('Heading\n=======\ntext <https://a.example>', 'Heading\n\ntext https://a.example'),
  { selection: '**a**', item: 0, submit: {}, copies: 'a' },
  { item: 0, submit: {}, shows: 'Required' },
  {
    item: 0,
    submit: { text: '**Meeting notes**\n- [Budget](https://docs.example/budget) is *approved*\n- Next call: **Friday**' },
    copies: 'Meeting notes\n- Budget is approved\n- Next call: Friday',
    preview: true,
  },
])()
