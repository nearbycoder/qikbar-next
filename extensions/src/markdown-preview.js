const preview = (text) => {
  if (!text.trim()) throw new Error('There is no text to preview')
  const words = text.match(/[\p{L}\p{N}’'-]+/gu)?.length ?? 0
  return { title: 'Preview', detail: text, meta: [{ label: 'Words', value: words.toLocaleString() }] }
}

export default {
  id: 'markdown-preview',
  title: 'Markdown Preview',
  about: 'See how Markdown looks before you post it.',
  icon: 'eye',
  tags: ['Text'],
  items: [
    {
      title: 'Preview Markdown',
      keywords: ['md', 'render', 'view', 'readme', 'format'],
      run: ({ selection }) => ({
        title: 'Markdown Preview',
        button: 'Preview',
        form: [{ name: 'text', label: 'Markdown', type: 'textarea', value: selection, placeholder: '# Title\n\nSome **bold** text', help: 'Go back to keep writing: your text stays.' }],
        submit: ({ text }) => preview(text),
      }),
    },
    {
      title: 'Preview Markdown from Clipboard',
      keywords: ['md', 'render', 'paste'],
      quiet: true,
      run: async () => preview(await navigator.clipboard.readText()),
    },
  ],
}

export const demo = 'preview markdown'
export const tests = [
  { item: 'Preview Markdown', submit: { text: '# Hi\n\nSome **bold** text' }, shows: ['Preview', '# Hi', 'Words\n4'], then: { enter: true, copies: '# Hi\n\nSome **bold** text' } },
  { item: 'Preview Markdown', submit: { text: ' \n' }, fails: 'no text to preview' },
  { selection: '*x*', item: 'Preview Markdown', submit: {}, shows: '*x*' },
  { clipboard: '- a\n- b', item: 'from Clipboard', shows: ['- a\n- b', 'Words'] },
  { item: 'from Clipboard', fails: 'no text to preview' },
  {
    item: 'Preview Markdown',
    submit: { text: '# Trip to Lisbon\n\nThree days, **two of them by the sea**.\n\n## To do\n\n- [x] Book the train\n- [x] Find a room in *Alfama*\n- [ ] Pack a rain jacket\n\n| Day | Plan |\n| --- | --- |\n| Friday | Old town and tram 28 |\n| Saturday | Beach in Cascais |\n\n> Bring comfortable shoes: the city has seven hills.' },
    then: { enter: true, preview: true, copies: /^# Trip to Lisbon\n/ },
  },
]
