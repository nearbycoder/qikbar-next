// Role=element that has it already|what it is
const ROLES = `Landmarks
banner=header|Top of the site
complementary=aside|Supporting content beside the main one
contentinfo=footer|Bottom of the site
form=form|Form, when it has a name
main=main|Main content, once per page
navigation=nav|Links for getting around
region=section|Important part, when it has a name
search=search|Search
Controls
button=button|Starts an action
checkbox=input type="checkbox"|On, off or mixed
combobox=select|Text field with a list of choices
link=a href|Goes somewhere
listbox=select multiple|List to choose from
option=option|Choice in a listbox
menu|Actions of an app, not site navigation
menubar|Menu that stays visible, as in desktop apps
menuitem|Action in a menu
menuitemcheckbox|Menu item that is on or off
menuitemradio|Menu item, one of a group
radio=input type="radio"|One of several choices
radiogroup|Group of radio buttons
searchbox=input type="search"|Text field for searching
slider=input type="range"|Value picked by dragging
scrollbar|Scrolls an area, when the browser’s own isn’t used
spinbutton=input type="number"|Number with up and down
switch|On or off, at once
tab|Label that shows its panel
tablist|Row of tabs
tabpanel|Content of a tab
textbox=textarea|Text input
tree|List with branches that open
treeitem|Entry of a tree
treegrid|Table with rows that open
grid|Table with arrow key navigation, like a spreadsheet
gridcell|Cell of a grid
Messages
alert|Read out at once: errors, warnings
status=output|Read out when there is a pause: saved, 5 results
log|New entries are read out, such as chat
timer|Clock or countdown, not read out by itself
marquee|Changing, unimportant text, such as a ticker
progressbar=progress|How far a task is
Windows
dialog=dialog|Window over the page, needs a name
alertdialog|Dialog that needs an answer
tooltip|Short hint on hover and focus
Structure
article=article|Stands alone, such as a post or comment
heading=h2|Heading, needs aria-level
img=img|Picture made of several elements, needs a name
figure=figure|Picture or code with a caption
list=ul|List
listitem=li|Entry of a list
table=table|Table to read
row=tr|Row
rowgroup=tbody|Group of rows
columnheader=th|Header of a column
rowheader=th scope="row"|Header of a row
cell=td|Cell
group=fieldset|Things that belong together
separator=hr|Divider
toolbar|Group of buttons
feed|List of articles that grows while scrolling
meter=meter|Amount in a known range
math=math|Formula
note|Side remark
document|Content to read inside an app
application|Handles all keys itself; rarely right
presentation|Hides the meaning, keeps the content; same as none
none|Hides the meaning, keeps the content; same as presentation
generic=div|No meaning; not meant to be written by hand
Text
paragraph=p|Paragraph
blockquote=blockquote|Quote
caption=caption|Title of a table
code=code|Code
term=dfn|Term that is being explained
definition|Explanation of a term
strong=strong|Important
emphasis=em|Stressed
deletion=del|Removed text
insertion=ins|Added text
subscript=sub|Lower, as in H₂O
superscript=sup|Raised, as in x²
time=time|Date or time`

export default {
  id: 'aria-roles',
  title: 'ARIA Roles',
  about: 'Find an ARIA role by what it is for, and the HTML element that has it built in.',
  icon: 'users',
  tags: ['Developer'],
  items: [
    {
      title: 'ARIA Roles',
      keywords: ['accessibility', 'a11y', 'screen reader', 'wai-aria', 'landmark'],
      run() {
        let section
        return {
          title: 'ARIA Roles',
          placeholder: 'Role or purpose',
          empty: 'No such role',
          list: ROLES.split('\n').flatMap((line) => {
            const [name, about] = line.split('|')
            if (!about) return (section = name), []
            const [, role, element] = name.match(/^(\w+)=?(.*)$/)
            return [{ title: role, subtitle: about, hint: element && `<${element}>`, section, keywords: [element], copy: `role="${role}"`, actions: element ? [{ title: 'Copy the HTML Element', icon: 'code', run: () => ({ copy: `<${element}>` }) }] : undefined }]
          }),
        }
      },
    },
  ],
}

export const demo = 'aria roles'
export const tests = [
  { item: 0, min: 60, first: 'banner' },
  { item: 0, type: 'on or off, at once', rows: 1, first: 'switch', then: { pick: 0, copies: 'role="switch"' } },
  { item: 0, type: 'getting around', shows: '<nav>', then: { action: 'HTML Element', copies: '<nav>' } },
  { item: 0, type: 'radiogroup', first: 'radiogroup', hides: 'fieldset' },
  { item: 0, type: 'scrollbar', first: 'scrollbar' },
  { item: 0, type: 'carousel', rows: 0, shows: 'No such role' },
]
