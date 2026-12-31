const TYPES = ['O−', 'O+', 'A−', 'A+', 'B−', 'B+', 'AB−', 'AB+']

/** Red cells fit when the donor has no marker (A, B or Rh +) that the patient lacks. */
const fits = (donor, patient) => [...donor.replace(/[O−]/g, '')].every((marker) => patient.includes(marker))
/** With plasma it is the other way around, and the Rh factor does not matter. */
const plasma = (donor, patient) => [...patient.replace(/[O−+]/g, '')].every((marker) => donor.includes(marker))

const rows = TYPES.map((type) => {
  const to = TYPES.filter((t) => fits(type, t))
  const from = TYPES.filter((t) => fits(t, type))
  const name = (list) => (list.length === 8 ? 'everyone' : list.join(', '))
  return {
    title: type,
    hint: to.length === 8 ? 'to all' : from.length === 8 ? 'from all' : undefined,
    icon: 'drop',
    keywords: [type.replace('−', '-'), type.replace('−', ' negative').replace('+', ' positive')],
    detail: `# ${type}\n\n**Can give red cells to**\n${name(to)}\n\n**Can receive red cells from**\n${name(from)}\n\n**Can give plasma to**\n${name(TYPES.filter((t) => plasma(type, t)))}\n\n**Can receive plasma from**\n${name(TYPES.filter((t) => plasma(t, type)))}\n\n*Hospitals always test before a transfusion.*`,
    copy: `${type} gives red cells to ${name(to)} and receives them from ${name(from)}.`,
  }
})

export default {
  id: 'blood-types',
  title: 'Blood Types',
  about: 'Which blood types can give to and receive from each other.',
  icon: 'drop',
  tags: ['Health'],
  items: [
    {
      title: 'Blood Type Compatibility',
      keywords: ['donor', 'recipient', 'transfusion', 'rh factor', 'plasma', 'o negative', 'ab positive', 'donate'],
      run: () => ({ title: 'Blood Type Compatibility', placeholder: 'O-, A positive…', split: true, empty: 'Type O, A, B or AB, with + or -', list: rows }),
    },
  ],
}

export const demo = 'blood type compatibility'
export const tests = [
  { item: 0, rows: 8, first: 'O−', shows: ['to all', '**Can give red cells to**\neveryone', '**Can receive red cells from**\nO−', '**Can give plasma to**\nO−, O+', 'Hospitals always test'], then: { pick: 0, copies: 'O− gives red cells to everyone and receives them from O−.' } },
  { item: 0, type: 'a+', then: { select: 'A+', shows: ['**Can give red cells to**\nA+, AB+', '**Can receive red cells from**\nO−, O+, A−, A+', '**Can give plasma to**\nO−, O+, A−, A+'] } },
  { item: 0, type: 'b-', then: { select: 'B−', shows: ['**Can give red cells to**\nB−, B+, AB−, AB+', '**Can receive red cells from**\nO−, B−', '**Can receive plasma from**\nB−, B+, AB−, AB+'] } },
  { item: 0, type: 'ab positive', select: 'AB+', shows: ['from all', '**Can give red cells to**\nAB+', '**Can give plasma to**\neveryone', '**Can receive red cells from**\neveryone'] },
  { item: 0, type: 'xyz', rows: 0, shows: 'Type O, A, B or AB' },
]
