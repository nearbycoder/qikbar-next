function shuffle(list) {
  const out = [...list]
  for (let i = out.length; i > 1; ) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % i--
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

function view(people, teams) {
  // Dealing like cards keeps team sizes within one person of each other.
  const all = Array.from({ length: teams }, () => [])
  shuffle(people).forEach((name, i) => all[i % teams].push(name))
  const lines = all.map((team, i) => `Team ${i + 1}: ${team.join(', ')}`)
  return {
    title: `${people.length} People, ${teams} Teams`,
    list: all.map((team, i) => ({ title: `Team ${i + 1}`, subtitle: team.join(', '), hint: `${team.length}`, icon: 'users', copy: lines[i] })),
    actions: [
      { title: 'Shuffle Again', icon: 'refresh', run: (ctx) => (ctx.render(view(people, teams)), false) },
      { title: 'Copy All Teams', icon: 'copy', run: () => ({ copy: lines.join('\n') }) },
    ],
  }
}

export default {
  id: 'team-splitter',
  title: 'Team Splitter',
  about: 'Split a list of people into random teams of equal size.',
  icon: 'users',
  tags: ['Productivity'],
  items: [
    {
      title: 'Split Into Teams',
      keywords: ['random', 'groups', 'pairs', 'names', 'divide', 'class'],
      run: ({ store }) => ({
        title: 'Split Into Teams',
        button: 'Make Teams',
        form: [
          { name: 'names', label: 'People', type: 'textarea', placeholder: 'Ann, Bo, Cy, Di', value: store.get('names') ?? '', help: 'One per line, or with commas. Kept in this browser.' },
          { name: 'means', label: 'Make', type: 'select', value: 'This many teams', options: ['This many teams', 'Teams of this size'] },
          { name: 'number', label: 'Number', type: 'number', value: 2 },
        ],
        submit({ names, number, means }) {
          const people = names.split(/[\n,]/).map((x) => x.trim()).filter(Boolean)
          const teams = means === 'This many teams' ? number : Math.ceil(people.length / number)
          if (people.length < 2) throw new Error('Enter at least two people')
          if (!Number.isInteger(number) || number < 1 || teams < 2 || teams > people.length) throw new Error(`That does not split ${people.length} people into two or more teams`)
          store.set('names', names)
          return view(people, teams)
        },
      }),
    },
  ],
}

export const demo = 'split into teams'
export const tests = [
  {
    item: 0,
    submit: { names: 'Ann, Bo\nCy, Di\nEd,' },
    rows: 2,
    shows: ['5 People, 2 Teams', 'Team 1', 'Team 2'],
    check: ({ rows }) => rows.map((r) => r.hint).join() === '3,2' && rows.flatMap((r) => r.subtitle.split(', ')).sort().join() === 'Ann,Bo,Cy,Di,Ed',
    stores: { names: 'Ann, Bo\nCy, Di\nEd,' },
    then: [{ action: 'Shuffle Again', rows: 2 }, { action: 'Copy All', copies: /^Team 1: \w+, \w+, \w+\nTeam 2: \w+, \w+$/ }],
  },
  { item: 0, submit: { names: 'a,b,c,d,e,f,g', number: 3, means: 'Teams of this size' }, rows: 3, check: ({ rows }) => rows.map((r) => r.hint).join() === '3,2,2', then: { pick: 1, copies: /^Team 2: \w, \w$/ } },
  { store: { names: 'x,y' }, item: 0, submit: {}, rows: 2 },
  { item: 0, submit: { names: 'Ann' }, fails: 'at least two people' },
  { item: 0, submit: { names: 'a,b,c', number: 4 }, fails: 'does not split 3 people' },
  { item: 0, submit: { names: 'a,b,c', number: 0, means: 'Teams of this size' }, fails: 'does not split' },
  { item: 0, submit: { names: 'Maya, Leo, Nina, Omar, Priya, Tom, Zoe, Finn, Ada, Hugo, Iris', number: 3 }, rows: 3, shows: '11 People, 3 Teams', preview: true },
]
