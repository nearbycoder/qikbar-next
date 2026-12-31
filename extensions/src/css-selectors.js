const SELECTORS = `nav a|Any link inside nav, however deep
ul > li|Items directly inside the list
h2 + p|The paragraph right after a heading
h2 ~ p|All paragraphs after a heading, with the same parent
.card.active|Has both classes
.a, .b|Either one
:is(h1, h2, h3) a|Links in any of these
:where(ul, ol)|Like :is, but weighs nothing, so it is easy to override
:not(.active)|Everything but these
.card:has(img)|A parent that contains a picture
form:has(:user-invalid)|A form with a mistake
[href^="https"]|Attribute starts with
[href$=".pdf"]|Attribute ends with
[href*="shop"]|Attribute contains
[class~="card"]|Attribute has this whole word
[lang|="en"]|en or en-US
[type="text" i]|Ignores upper and lower case
[disabled]|Has the attribute
:first-child|First in its parent
:last-child|Last in its parent
:only-child|Alone in its parent
:nth-child(odd)|Every other one, for striped rows
:nth-child(3n)|Every third
:nth-child(-n + 3)|The first three
:nth-child(n + 4)|All from the fourth on
:nth-last-child(2)|Second from the end
:nth-child(2 of .card)|The second card, other children don’t count
li:first-child:nth-last-child(n + 5)|First of at least five items
p:first-of-type|First paragraph in its parent
:empty|No content at all
:root|The html element, for variables
:hover|Mouse is over it
:active|Being pressed
:focus-visible|Reached with the keyboard
:focus-within|Has the focus somewhere inside
:target|The # of the address points to it
:visited|Links already opened
:checked|Checked box or chosen option
:disabled|Can’t be used
:required|Must be filled in
:user-invalid|Wrong, after the person has typed
:placeholder-shown|Still empty
:read-only|Can’t be edited
:popover-open|A popover that is showing
:modal|A dialog opened with showModal()
:fullscreen|Fills the screen
:defined|Custom element that is ready
:host|The element itself, from inside a web component
::before|Text or shape in front, needs content
::after|Text or shape behind, needs content
::placeholder|The hint in an empty field
::selection|Text people have selected
::marker|Bullet or number of a list item
::first-letter|First letter, for drop caps
::first-line|First line as it is broken now
::backdrop|Behind a dialog
::file-selector-button|Button of a file input
::part(name)|Part of a web component`

export default {
  id: 'css-selectors',
  title: 'CSS Selectors',
  about: 'Find a CSS selector by what it should match, and copy it.',
  icon: 'target',
  tags: ['Developer'],
  items: [
    {
      title: 'CSS Selectors',
      keywords: ['pseudo-class', 'nth-child', 'has', 'not', 'attribute', 'querySelector'],
      run: () => ({
        title: 'CSS Selectors',
        placeholder: 'What should it match?',
        empty: 'Nothing for that. Try first, starts with or parent.',
        list: SELECTORS.split('\n').map((line) => {
          const [, title, subtitle] = line.match(/^(.+)\|(.+)$/)
          return { title, subtitle, copy: title }
        }),
      }),
    },
  ],
}

export const demo = 'css selectors'
export const tests = [
  { item: 0, rows: 58 },
  { item: 0, type: 'every third', rows: 1, then: { pick: 0, copies: ':nth-child(3n)' } },
  { item: 0, type: 'en-us', first: '[lang|="en"]' },
  {
    name: 'the counting selectors match what they say',
    html: '<ul><li>1<li>2<li>3<li>4<li>5</ul>',
    item: 0,
    check({ document, rows }) {
      const texts = (s) => [...document.querySelectorAll('li' + s)].map((e) => e.textContent).join('')
      const has = (s) => rows.some((r) => r.title === s)
      return Object.entries({ ':nth-child(odd)': '135', ':nth-child(3n)': '3', ':nth-child(n + 4)': '45', ':nth-last-child(2)': '4', ':last-child': '5' }).every(([s, want]) => has(s) && texts(s) === want)
    },
  },
  { item: 0, type: 'javascript', rows: 0, shows: 'Nothing for that' },
]
