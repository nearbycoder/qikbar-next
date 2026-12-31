const DAY = 864e5
const show = (t, options) => new Date(t).toLocaleDateString(undefined, { ...options, timeZone: 'UTC' })
const full = { dateStyle: 'full' }

export default {
  id: 'birthday-facts',
  title: 'Birthday Facts',
  about: 'The weekday you were born, days lived, your next birthday and round day counts.',
  icon: 'gift',
  tags: ['Time'],
  items: [
    {
      title: 'Birthday Facts',
      keywords: ['born', 'weekday', 'days old', 'next birthday', 'milestone', '10000 days'],
      args: [{ name: 'born', placeholder: 'Date of birth', type: 'date' }],
      run({ args }) {
        const now = new Date()
        const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
        const born = Date.parse(args.born)
        if (born > today) throw new Error('Enter a date of birth in the past')
        const date = new Date(born)
        const days = Math.round((today - born) / DAY)
        // February 29 becomes February 28 in other years.
        const birthday = (year) => Math.min(Date.UTC(year, date.getUTCMonth(), date.getUTCDate()), Date.UTC(year, date.getUTCMonth() + 1, 0))
        const year = now.getFullYear() + (birthday(now.getFullYear()) < today || born === today)
        const age = year - date.getUTCFullYear()
        const wait = Math.round((birthday(year) - today) / DAY)
        const mark = (Math.floor(days / 1000) + 1) * 1000
        const row = (hint, title, subtitle) => ({ id: hint, title, hint, subtitle, icon: 'gift', copy: title })
        // The birthday falls on the weekday of birth again.
        let same = year
        while (new Date(birthday(same)).getUTCDay() !== date.getUTCDay()) same++
        return {
          title: show(born, { dateStyle: 'long' }),
          list: [
            row('Born on a', show(born, { weekday: 'long' })),
            row('Next birthday', show(birthday(year), full), `${wait ? `In ${wait} day${wait > 1 ? 's' : ''}` : 'Today'}, turning ${age}`),
            row('Days lived', days.toLocaleString(), `About ${Math.round(days * 24).toLocaleString()} hours`),
            row(`${mark.toLocaleString()} days old`, show(born + mark * DAY, full), `In ${(mark - days).toLocaleString()} days`),
            row('Birthday on that weekday again', String(same), `Turning ${same - date.getUTCFullYear()}`),
          ],
        }
      },
    },
  ],
}

export const demo = 'birthday facts'
export const tests = [
  { item: 0, args: { born: '1990-05-20' }, preview: true, rows: 5, first: 'Sunday', shows: ['Wednesday, May 20, 2026', 'In 125 days, turning 36', '13,024', 'Sunday, September 17, 2028', 'In 976 days', '14,000 days old', '2029', 'Turning 39'], then: { pick: 2, copies: '13,024' } },
  { item: 0, args: { born: '2000-01-15' }, first: 'Saturday', shows: 'Today, turning 26' },
  { item: 0, args: { born: '2026-01-15' }, shows: ['In 365 days, turning 1', 'Days lived'], hides: 'turning 0' },
  { item: 0, args: { born: '2004-02-29' }, shows: 'Saturday, February 28, 2026' },
  { item: 0, args: { born: '2030-01-01' }, fails: 'in the past' },
]
