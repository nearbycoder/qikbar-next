const TOKENS = String.raw`Characters
.|Any character except a line break
\d|Digit; \D is anything else
\w|Letter a to z or A to Z, digit or _; \W is anything else
\s|Space, tab or line break; \S is anything else
[abc]|One of these
[^abc]|Any but these
[a-z]|Range
\p{L}|Letter of any language, needs the u flag
\n|Line break; \t is a tab
\.|A real dot; \ also escapes * + ? ( ) [ ] { } ^ $ \ / and the bar
How many
*|0 or more
+|1 or more
?|0 or 1
{3}|Exactly 3
{2,5}|2 to 5
{2,}|2 or more
*?|As few as possible; ? works after + and { } too
Where
^|Start of the text, or of the line with the m flag
$|End of the text, or of the line with the m flag
\b|Edge of a word
(?=abc)|Followed by abc, which is not part of the match
(?!abc)|Not followed by abc
(?<=abc)|After abc, which is not part of the match
(?<!abc)|Not after abc
Groups
(abc)|Group to repeat or reuse
(?:abc)|Group that isn’t remembered
(?<year>\d{4})|Group with a name
\1|The same text as group 1 again
a|b|Either one
$1|Group 1 in the replacement
$<year>|Named group in the replacement
$&|The whole match in the replacement
Flags
g|All matches, not only the first
i|Ignore upper and lower case
m|^ and $ match at every line
s|The dot matches line breaks too
u|Full Unicode, for emoji and \p{…}
y|Match exactly at lastIndex
Ready to use
^\s+|\s+$|Spaces at the start and end
\s{2,}|Two or more spaces
^\s*$|Empty line, needs the m flag
"([^"\\]|\\.)*"|Text in double quotes, with escapes
\d(?=(\d{3})+\b)|Digit before a thousands separator in a whole number, replace with $&,
\b(\w+)\s+\1\b|The same word twice
^(?=.*\d)(?=.*[a-z]).{8,}$|At least 8 characters with a digit and a small letter`

export default {
  id: 'regex-cheatsheet',
  title: 'Regex Cheat Sheet',
  about: 'Look up JavaScript regular expression syntax by what it matches.',
  icon: 'hash',
  tags: ['Developer'],
  items: [
    {
      title: 'Regex Cheat Sheet',
      keywords: ['regular expression', 'regexp', 'pattern', 'lookahead', 'capture group'],
      run() {
        let section
        return {
          title: 'Regular Expressions',
          placeholder: 'What should it match?',
          empty: 'Nothing for that. Try digit, repeat or lookahead.',
          list: TOKENS.split('\n').flatMap((line) => {
            const [, title, subtitle] = line.match(/^(.+)\|(.+)$/) ?? []
            if (!title) return (section = line), []
            return [{ id: section + title, title, subtitle, section, copy: title }]
          }),
        }
      },
    },
  ],
}

export const demo = 'regex cheat sheet'
export const tests = [
  { item: 0, min: 45, first: '.' },
  { item: 0, type: 'real dot', rows: 1, first: '\\.' },
  { item: 0, type: '(?<!', rows: 1, then: { pick: 0, copies: '(?<!abc)' } },
  { item: 0, type: 'edge of', rows: 1, first: '\\b' },
  {
    name: 'the ready patterns work',
    item: 0,
    type: 'ready to use',
    rows: 7,
    check({ rows }) {
      const re = (i, flags) => new RegExp(rows[i].title, flags)
      return (
        '  a b '.replace(re(0, 'g'), '') === 'a b' && 'a  b   c'.replace(re(1, 'g'), ' ') === 'a b c' && 'a\n \nb'.match(re(2, 'gm')).length === 1 && 'say "a \\" b" c'.match(re(3))[0] === '"a \\" b"' &&
        '1234567'.replace(re(4, 'g'), '$&,') === '1,234,567' && re(5).test('it is is so') && !re(5).test('this is') && re(6).test('abcdefg1') && !re(6).test('abcdefgh')
      )
    },
  },
  { item: 0, type: 'photoshop', rows: 0, shows: 'Nothing for that' },
]
