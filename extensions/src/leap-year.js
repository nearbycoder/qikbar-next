const QUERY = /^(?:(?:is )?(\d{4})(?: an?)? leap year|leap year (\d{4}))\??$/i
const leap = (y) => !(y % 4) && (!!(y % 100) || !(y % 400))

function near(year, step) {
  do year += step
  while (!leap(year))
  return year
}

function rows(year) {
  if (!(year >= 1583 && year <= 9999)) return []
  const is = leap(year)
  const why = year % 4 ? 'It cannot be divided by 4' : year % 100 ? 'It can be divided by 4' : is ? 'It can be divided by 400' : 'It can be divided by 100, but not by 400'
  const title = `${year} is ${is ? '' : 'not '}a leap year`
  const row = (hint, y) => ({ id: hint, title: String(y), hint, subtitle: `February 29 is a ${new Date(Date.UTC(y, 1, 29)).toLocaleDateString(undefined, { weekday: 'long', timeZone: 'UTC' })}`, icon: 'calendar', copy: String(y) })
  return [{ id: 'year', title, subtitle: why, hint: `${365 + is} days`, icon: is ? 'check' : 'x', copy: title }, ...(is ? [row('This leap day', year)] : []), row('Next leap year', near(year, 1)), row('Leap year before', near(year, -1))]
}

export default {
  id: 'leap-year',
  title: 'Leap Year',
  about: 'See if a year is a leap year and why, with the leap years before and after it.',
  icon: 'calendar',
  tags: ['Time'],
  items: [
    {
      title: 'Leap Year Check',
      keywords: ['february 29', '366 days', 'leap day'],
      run: () => ({
        title: 'Leap Year',
        placeholder: `A year (${new Date().getFullYear()})`,
        empty: 'Type a year from 1583 to 9999. The rule started in 1582.',
        wait: 0,
        list: (query) => rows(query.trim() ? +query : new Date().getFullYear()),
      }),
    },
  ],
  sources: [{ title: 'Leap year', match: QUERY, top: true, search: (query) => rows(+query.match(/\d{4}/)[0]) }],
}

export const demo = 'leap year 2028'
export const tests = [
  { query: 'leap year 2028', rows: 4, first: '2028 is a leap year', shows: ['divided by 4', '366 days', 'February 29 is a Tuesday', '2032', '2024'], then: { pick: 0, copies: '2028 is a leap year' } },
  { query: 'is 1900 a leap year?', rows: 3, first: '1900 is not a leap year', shows: ['not by 400', '365 days', '1904', '1896'] },
  { query: 'leap of faith', rows: 0 },
  { query: 'leap year 1200', rows: 0 },
  { item: 0, first: '2026 is not a leap year', then: [{ type: '2000', first: '2000 is a leap year', shows: 'divided by 400' }, { type: 'soon', rows: 0, shows: 'Type a year' }] },
]
