const fence = (code) => (code.trim() ? '```sh\n' + code.trim() + '\n```' : '')

const build = ({ name, about, install, use, license }) =>
  [
    `# ${name.trim()}`,
    about.trim(),
    fence(install) && `## Install\n\n${fence(install)}`,
    fence(use) && `## Usage\n\n${fence(use)}`,
    '## Contributing\n\nIssues and pull requests are welcome. For a large change, open an issue first.',
    license.trim() && `## License\n\n[${license.trim()}](LICENSE)`,
  ]
    .filter(Boolean)
    .join('\n\n') + '\n'

export default {
  id: 'readme-template',
  title: 'README Template',
  about: 'Fill in five fields and copy a clean README.md for a project.',
  icon: 'book',
  tags: ['Developer'],
  items: [
    {
      title: 'Create README',
      keywords: ['markdown', 'documentation', 'template', 'project', 'github'],
      run: () => ({
        title: 'New README',
        button: 'Create README',
        form: [
          { name: 'name', label: 'Project name' },
          { name: 'about', label: 'What does it do, and for whom?', type: 'textarea', placeholder: 'A command line tool that …' },
          { name: 'install', label: 'Install commands', type: 'textarea', placeholder: 'npm install my-project', optional: true },
          { name: 'use', label: 'First command to try', type: 'textarea', placeholder: 'npx my-project --help', optional: true },
          { name: 'license', label: 'License', value: 'MIT', optional: true },
        ],
        submit(values) {
          const copy = build(values)
          return { title: 'README.md', detail: copy, copy }
        },
      }),
    },
  ],
}

export const demo = 'create readme'
export const tests = [
  {
    item: 0,
    then: [
      { submit: { name: 'Zap ', about: 'Resizes photos.', install: 'npm i zap' }, shows: '# Zap' },
      { enter: true, copies: '# Zap\n\nResizes photos.\n\n## Install\n\n```sh\nnpm i zap\n```\n\n## Contributing\n\nIssues and pull requests are welcome. For a large change, open an issue first.\n\n## License\n\n[MIT](LICENSE)\n' },
    ],
  },
  { item: 0, submit: { name: 'A', about: 'B', use: 'a --help', license: '' }, shows: '## Usage\n\n```sh\na --help', hides: ['## License', '## Install'] },
  { item: 0, submit: { about: 'x' }, shows: 'Project name: Required' },
]
