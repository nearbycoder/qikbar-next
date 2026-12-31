// Tag with its usual attributes, then what it is for. A "/" after the name means there is no closing tag.
const TAGS = `Page|html lang|The whole page|head|Title, styles and other data|title|Name in the tab and in search results|meta/ name content|Description, viewport and so on|link/ rel href|Style sheet or icon|style|CSS inside the page|script src|JavaScript|noscript|Shown when scripts are off|base/ href|Address that short links start from|body|Everything people see
Sections|header|Top of a page or section|nav|Main links|main|The main content, once per page|article|Post, comment or card that stands alone|section|Part with its own heading|aside|Side note or sidebar|footer|Bottom of a page or section|h1|Main heading; h2 to h6 go below it|hgroup|Heading with a subtitle|search|Search or filter form|address|Contact details|div|Box without a meaning
Text|p|Paragraph|a href|Link|strong|Important, bold|em|Stressed, italic|small|Fine print|mark|Highlight|b|Bold without extra importance|i|Term or foreign words, italic|u|Marked as wrong, underlined|s|No longer true, crossed out|del|Removed text|ins|Added text|sub|Lower, as in H₂O|sup|Raised, as in x²|code|Code|kbd|Key to press|samp|Output of a program|var|Variable|pre|Keeps spaces and line breaks|blockquote cite|Long quote|q|Short quote|cite|Title of a work|abbr title|Abbreviation|dfn|Term being defined|time datetime|Date or time|data value|Text with a value for machines|span|Inline text without a meaning|br/|Line break|wbr/|May break here|hr/|Change of topic, line|bdi|Name in an unknown writing direction|bdo dir|Forced writing direction|ruby|Text with pronunciation above it|rt|The pronunciation in ruby
Lists|ul|List with bullets|ol|Numbered list|li|List item|dl|Terms with descriptions|dt|Term|dd|Description|menu|List of commands
Media|img/ src alt width height|Picture|picture|Picture in several formats|source/ srcset type|One of the formats|figure|Picture, chart or code with a caption|figcaption|Caption of a figure|video src controls|Video|audio src controls|Sound|track/ kind src srclang|Subtitles|iframe src title|Another page inside this one|canvas width height|Drawing by script|map name|Picture with clickable areas|area/ shape coords href alt|Clickable area|object data type|Embedded file|embed/ src type|Embedded file
Tables|table|Table|caption|Title of a table|thead|Header rows|tbody|Main rows|tfoot|Total rows|tr|Row|th scope|Header cell|td|Cell|colgroup|Group of columns|col/|Column, for styling
Forms|form action method|Form|label for|Name of a field|input/ type name|Field, checkbox or radio button|textarea name rows|Text with several lines|select name|Menu|option value|Choice in a menu|optgroup label|Group of choices|datalist id|Suggestions for an input|button type|Button|fieldset|Group of fields|legend|Title of a group|output for|Result of a calculation|progress max value|How much is done|meter min max value|Amount in a known range
Interactive|details|Opens and closes|summary|Visible line of details|dialog|Window over the page|template|HTML for scripts to copy|slot name|Place in a web component`

export default {
  id: 'html-tags',
  title: 'HTML Tags',
  about: 'Find the right HTML element by what it is for, and copy it with its attributes.',
  icon: 'code',
  tags: ['Developer'],
  items: [
    {
      title: 'HTML Tags',
      keywords: ['element', 'semantic', 'markup', 'reference'],
      run: () => ({
        title: 'HTML Tags',
        placeholder: 'Tag or purpose',
        empty: 'No such tag',
        list: TAGS.split('\n').flatMap((line) => {
          const [section, ...cells] = line.split('|')
          return cells.flatMap((spec, i) => {
            if (i % 2) return []
            const [tag, ...attributes] = spec.split(' ')
            const name = tag.replace('/', '')
            const copy = `<${[name, ...attributes.map((a) => (a === 'controls' ? a : a + '=""'))].join(' ')}>${tag === name ? `</${name}>` : ''}`
            return [
              {
                title: `<${name}>`,
                subtitle: cells[i + 1],
                section,
                copy,
                actions: [{ title: 'Read More on MDN', icon: 'external', run: (ctx) => ctx.go(`https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/${name === 'h1' ? 'Heading_Elements' : name}`) }],
              },
            ]
          })
        }),
      }),
    },
  ],
}

export const demo = 'html tags'
export const tests = [
  { item: 0, min: 100, first: '<html>' },
  { item: 0, type: 'clickable area', shows: '<area>' },
  { item: 0, select: '<img>', then: [{ pick: '<img>', copies: '<img src="" alt="" width="" height="">' }] },
  { item: 0, type: 'subtitles', rows: 1, first: '<track>', then: { action: 'Read More', opens: 'https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/track' } },
  { item: 0, then: { pick: '<video>', copies: '<video src="" controls></video>' } },
  { item: 0, type: 'marquee', rows: 0, shows: 'No such tag' },
]
