const PROPERTIES = `Layout
display: flex;|Children in a row or column
display: grid;|Children in rows and columns
grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));|As many equal columns as fit
grid-column: span 2;|Take up two columns
flex-direction: column;|Children below each other
flex-wrap: wrap;|Continue on the next line
flex: 1;|Share the free space
gap: 1rem;|Space between children
justify-content: space-between;|Spread along the row
align-items: center;|Center across the row
place-items: center;|Center both ways in a grid
position: sticky;|Stay in view while scrolling, needs top
inset: 0;|Fill the parent when positioned
z-index: 1;|In front of or behind others
columns: 2;|Text in columns, like a newspaper
Size and space
width: fit-content;|As wide as its content
max-width: 65ch;|Comfortable length for lines of text
height: 100dvh;|As high as the visible screen, on phones too
aspect-ratio: 16 / 9;|Keep the proportions
box-sizing: border-box;|Padding and border count as width
margin-inline: auto;|Center a block
padding: 1rem;|Space inside
overflow: auto;|Scroll when the content is too big
object-fit: cover;|Fill the box and crop the picture
Text
font-weight: 600;|Bold or light
font-variant-numeric: tabular-nums;|Digits of equal width, for tables
letter-spacing: 0.05em;|Space between letters
text-align: center;|Left, right or centered
text-wrap: balance;|Lines of equal length, for headings
text-overflow: ellipsis;|Cut with …, needs overflow and nowrap
white-space: nowrap;|Never break the line
white-space: pre-wrap;|Keep spaces and line breaks
overflow-wrap: anywhere;|Break long words and links
hyphens: auto;|Hyphenate, needs lang in the HTML
text-decoration: underline;|Line below or through
text-transform: uppercase;|Capital letters
-webkit-line-clamp: 3; display: -webkit-box; -webkit-box-orient: vertical; overflow: hidden;|Cut after three lines
list-style: none;|No bullets
Look
color: CanvasText;|Text color
background: linear-gradient(#fff, #ddd);|Color, picture or gradient behind
border: 1px solid;|Line around
border-radius: 8px;|Round corners
box-shadow: 0 2px 8px rgb(0 0 0 / 20%);|Shadow
outline: 2px solid;|Line outside the border, for focus
opacity: 0.5;|See-through
filter: grayscale(1);|Blur, gray or brighter
backdrop-filter: blur(8px);|Blur what is behind, frosted glass
clip-path: circle();|Cut to a shape
accent-color: rebeccapurple;|Color of checkboxes and sliders
color-scheme: light dark;|Let the browser use dark mode
Movement and touch
transition: opacity 0.2s;|Change smoothly
animation: spin 1s linear infinite;|Play @keyframes
translate: 0 -50%;|Move
rotate: 45deg;|Turn
scale: 1.1;|Make bigger or smaller
cursor: pointer;|Shape of the mouse pointer
pointer-events: none;|Clicks go through
user-select: none;|Text can’t be selected
touch-action: manipulation;|No zoom on double tap
resize: vertical;|Let people change the size
scroll-behavior: smooth;|Scroll softly to anchors
scroll-margin-top: 5rem;|Keep anchors clear of a sticky header
scroll-snap-type: x mandatory;|Stop at each slide
overscroll-behavior: contain;|The page behind doesn’t scroll
container-type: inline-size;|Allow @container queries
content-visibility: auto;|Skip drawing what is off screen`

export default {
  id: 'css-properties',
  title: 'CSS Properties',
  about: 'Find a CSS property by what it does and copy a declaration that works.',
  icon: 'palette',
  tags: ['Developer'],
  items: [
    {
      title: 'CSS Properties',
      keywords: ['style', 'center', 'reference', 'flex', 'grid', 'shadow'],
      run() {
        let section
        return {
          title: 'CSS Properties',
          placeholder: 'What should it do?',
          empty: 'Nothing for that. Try center, shadow or scroll.',
          list: PROPERTIES.split('\n').flatMap((line) => {
            const [title, subtitle] = line.split('|')
            if (subtitle)
              return [
                {
                  title,
                  subtitle,
                  section,
                  copy: title,
                  actions: [{ title: 'Read More on MDN', icon: 'external', run: (ctx) => ctx.go(`https://developer.mozilla.org/docs/Web/CSS/Reference/Properties/${title.split(':')[0].replace('-webkit-', '')}`) }],
                },
              ]
            section = title
            return []
          }),
        }
      },
    },
  ],
}

export const demo = 'css properties'
export const tests = [
  { item: 0, min: 65, first: 'display: flex;' },
  { item: 0, type: 'round corners', rows: 1, then: { pick: 0, copies: 'border-radius: 8px;' } },
  { item: 0, type: 'frosted', then: { action: 'Read More', opens: 'https://developer.mozilla.org/docs/Web/CSS/Reference/Properties/backdrop-filter' } },
  { item: 0, type: 'center', preview: true, min: 4 },
  { item: 0, type: 'javascript', rows: 0, shows: 'Nothing for that' },
]
