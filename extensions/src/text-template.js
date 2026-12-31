const BLANK = /\{\{\s*([^{}=]+?)\s*(?:=\s*([^{}]*?)\s*)?\}\}/g

function fill({ text }, ctx) {
  const blanks = new Map()
  for (const [, name, value] of text.matchAll(BLANK)) if (!blanks.get(name)) blanks.set(name, value)
  if (!blanks.size) throw new Error('Mark the blanks with double braces, such as {{name}}')
  ctx.store.set('text', text)
  return {
    title: 'Fill In',
    button: 'Copy Text',
    form: [...blanks].map(([name, value]) => ({ name, value, optional: true })),
    submit: (values) => ({ copy: text.replace(BLANK, (_, name) => values[name]), toast: 'Filled in and copied' }),
  }
}

export default {
  id: 'text-template',
  title: 'Text Template',
  about: 'Write a text with {{blanks}}, fill them in through a form and copy the result.',
  icon: 'edit',
  tags: ['Text'],
  items: [
    {
      title: 'Fill In a Template',
      keywords: ['placeholder', 'mail merge', 'variables', 'mustache', 'form letter', 'boilerplate', 'snippet'],
      run: ({ selection, store }) => ({
        title: 'Template',
        button: 'Next',
        form: [{
          name: 'text',
          label: 'Template',
          type: 'textarea',
          value: /\{\{.+\}\}/.test(selection) ? selection : (store.get('text') ?? 'Hi {{name}},\n\nThanks for your order of {{date = today}}.'),
          help: 'A blank is {{name}}, or {{name = usual value}}. The last template is kept in this browser.',
        }],
        submit: fill,
      }),
    },
  ],
}

export const demo = 'fill template'
const text = 'Dear {{ name }}, {{day=Monday}} is fine. Bye {{name}} {{full name}}'
export const tests = /* @__PURE__ */ (() => [
  {
    item: 0,
    shows: 'Hi {{name}}',
    then: [{ submit: { text }, shows: 'Monday', check: ({ view }) => view.form.map((f) => f.name).join() === 'name,day,full name', stores: { text } }, { submit: { name: '$& Ana', 'full name': '' }, copies: 'Dear $& Ana, Monday is fine. Bye $& Ana ' }],
  },
  { store: { text: 'Hello {{who}}' }, item: 0, shows: 'Hello {{who}}' },
  { store: { text: 'x' }, selection: 'I am {{me}}', item: 0, submit: {}, then: { submit: { me: 'Bo' }, copies: 'I am Bo' } },
  { name: 'usual value given later', item: 0, submit: { text: '{{a}} {{a = 1}}' }, then: { submit: {}, copies: '1 1' } },
  { item: 0, submit: { text: 'no blanks {x}' }, fails: 'double braces', stores: { text: undefined } },
  { item: 0, submit: { text: 'Hi {{name}},\n\nyour order {{number}} arrives on {{day = Friday}}.' }, then: { submit: { name: 'Maria', number: '4821' }, copies: 'Hi Maria,\n\nyour order 4821 arrives on Friday.', preview: true } },
])()
