// A section, then keys and what they do, two by two.
const KEYS = String.raw`Files|:w|Save|:wq|Save and quit|:q!|Quit without saving|:wa|Save all files|:e name|Open a file|:w !sudo tee %|Save a file opened without sudo|:%!sort|Sort all lines
Move|w|Next word|b|Back a word|e|End of the word|0|Start of the line|^|First text in the line|$|End of the line|gg|Top of the file|G|End of the file|42G|Go to line 42|{|Previous blank line|}|Next blank line|%|Matching bracket|Ctrl+D|Half a page down|Ctrl+U|Half a page up|zz|Put this line in the middle|fx|To the next x in the line|Ctrl+O|Back to where you were|Ctrl+I|Forward again
Edit|i|Insert before the cursor|a|Insert after the cursor|I|Insert at the start of the line|A|Insert at the end of the line|o|New line below|O|New line above|r|Replace one character|x|Delete one character|dd|Delete (cut) the line|D|Delete to the end of the line|dw|Delete to the next word|cc|Change the line|ciw|Change the word|ci"|Change the text in quotes|cit|Change the text in an HTML tag|da(|Delete with the brackets|u|Undo|Ctrl+R|Redo|.|Repeat the last change|J|Join with the next line|>>|Indent the line|<<|Outdent the line|gg=G|Indent the whole file|~|Switch upper and lower case|Ctrl+A|Add 1 to a number|gcc|Comment the line (Neovim 0.10)
Copy|yy|Copy (yank) the line|yiw|Copy the word|p|Paste after the cursor|P|Paste before the cursor|"+y|Copy to the system clipboard|"+p|Paste from the system clipboard|"0p|Paste the last copy, not the last delete|:%y+|Copy the whole file to the clipboard
Select|v|Select characters|V|Select lines|Ctrl+V|Select a block|vip|Select the paragraph|gv|Select the same again|o|Other end of the selection|Ctrl+V jj I|Insert in several lines, then Esc
Search|/text|Search|?text|Search backwards|n|Next match|N|Previous match|*|Search the word under the cursor|:noh|Stop highlighting matches|:s/old/new/g|Replace in this line|:%s/old/new/g|Replace in the whole file|:%s/old/new/gc|Replace and ask each time|:g/text/d|Delete lines with some text|:v/text/d|Delete lines without some text
Windows|:sp|Split above and below|:vs|Split side by side|Ctrl+W w|Next window|Ctrl+W h|Window to the left|Ctrl+W q|Close the window|Ctrl+W =|Make windows equal|:tabe name|Open in a new tab|gt|Next tab|:bn|Next buffer|:ls|List buffers
Macros|qa|Record macro a|q|Stop recording|@a|Play macro a|@@|Play it again|ma|Set mark a|${'`'}a|Go to mark a`

export default {
  id: 'vim-cheatsheet',
  title: 'Vim Cheat Sheet',
  about: 'Look up Vim keys and commands by what they do.',
  icon: 'keyboard',
  tags: ['Developer'],
  items: [
    {
      title: 'Find Vim Key',
      keywords: ['vi', 'neovim', 'command', 'cheat sheet', 'quit vim', 'motion'],
      run: () => ({
        title: 'Vim',
        placeholder: 'What do you want to do?',
        empty: 'No key for that. Try delete, copy or window.',
        list: KEYS.split('\n').flatMap((line) => {
          const [section, ...cells] = line.split('|')
          return cells.flatMap((copy, i) => (i % 2 ? [] : [{ title: cells[i + 1], hint: copy, copy, section, keywords: [copy] }]))
        }),
      }),
    },
  ],
}

export const demo = 'vim'
export const tests = [
  { item: 0, min: 80, first: 'Save', check: ({ rows }) => rows.every((r) => r.title && r.hint) },
  { item: 0, type: 'without saving', rows: 1, shows: ':q!', then: { pick: 0, copies: ':q!' } },
  { item: 0, type: 'mark a', shows: ['ma', '`a'] },
  { item: 0, type: 'whole file', then: { pick: 'Replace in the whole', copies: ':%s/old/new/g' } },
  { item: 0, type: 'emacs', rows: 0, shows: 'No key for that' },
]
