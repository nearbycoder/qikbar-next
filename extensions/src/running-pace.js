const MILE = 1.609344
const RACES = { '5 km': 5, '10 km': 10, 'Half marathon': 21.0975, Marathon: 42.195 }

const seconds = (text) => text.split(':').reduce((sum, part) => sum * 60 + +part, 0)
const time = (s) => {
  const t = Math.round(s)
  const two = (v) => String(v % 60).padStart(2, '0')
  return t < 3600 ? `${Math.floor(t / 60)}:${two(t)}` : `${Math.floor(t / 3600)}:${two(Math.floor(t / 60))}:${two(t)}`
}
const row = (hint, title, subtitle) => ({ id: hint, title, subtitle, hint, icon: 'clock', copy: title })

function rows(query) {
  const q = query.trim().toLowerCase()
  const pace = q.match(/^(\d+:[0-5]\d)\s*(?:\/|per |min\/)\s*(km|mi|mile)$/)
  if (pace) {
    const km = seconds(pace[1]) / (pace[2] === 'km' ? 1 : MILE)
    return km ? [...common(km).slice(pace[2] === 'km' ? 1 : 0), ...Object.entries(RACES).map(([name, d]) => row(name, time(km * d), 'At this pace all the way'))] : []
  }
  const [, number, unit, name, clock] = q.match(/^(?:(\d+\.?\d*)\s*(k|km|mi|miles?|m)|(half|marathon)(?: marathon)?),?\s+(?:in )?(\d+(?::[0-5]\d){1,2})$/) ?? []
  const km = name ? (name === 'half' ? 21.0975 : 42.195) : number * (unit === 'm' ? 0.001 : unit?.[0] === 'k' ? 1 : MILE)
  let total = clock && seconds(clock)
  if (!total || !km) return []
  // "marathon 3:30" means hours: nobody runs a kilometer in five seconds.
  if (total / km < 90) total *= 60
  return [
    ...common(total / km),
    // Riegel's formula: twice the distance takes a little more than twice the time. It says nothing about sprints.
    ...Object.entries(RACES).filter(([, d]) => km > 1.4 && Math.abs(d - km) > 0.1).map(([race, d]) => row(race, time(total * (d / km) ** 1.06), 'Predicted, with training for the distance')),
  ]
}

const common = (km) => [row('Pace per km', `${time(km)} /km`), row('Pace per mile', `${time(km * MILE)} /mi`), row('Speed', `${(3600 / km).toFixed(1)} km/h`, `${(3600 / km / MILE).toFixed(1)} mph`)]

export default {
  id: 'running-pace',
  title: 'Running Pace',
  about: 'Pace, speed and predicted race times from a distance and time, or a pace.',
  icon: '🏃',
  tags: ['Health'],
  items: [
    {
      title: 'Running Pace',
      keywords: ['marathon', '10k', '5k', 'half marathon', 'race', 'min/km', 'min/mile', 'splits', 'jogging', 'finish time'],
      run: () => ({ title: 'Running Pace', placeholder: '10k 50:00, or 5:30/km', empty: 'Type a distance and time, such as 10k 50:00 or half 1:45:00, or a pace such as 5:30/km', wait: 0, list: rows }),
    },
  ],
  sources: [{ title: 'Running Pace', match: /^((\d+(\.\d*)? ?(k|km|mi|miles?)|half|(half )?marathon) (in )?\d+(:\d\d){1,2}|\d+:\d\d ?(\/|per |min\/) ?(km|mi|mile))$/i, top: true, search: rows }],
}

export const demo = '10k 50:00'
export const tests = [
  { query: '10k 50:00', rows: 6, first: '5:00 /km', shows: ['8:03 /mi', '12.0 km/h', '7.5 mph', '23:59', '1:50:19', '3:50:01'], then: { pick: 0, copies: '5:00 /km' } },
  { query: '5:00/km', rows: 6, first: '8:03 /mi', shows: ['25:00', '50:00', '1:45:29', '3:30:59', 'At this pace'] },
  { item: 0, type: 'marathon 3:30', first: '4:59 /km' },
  { item: 0, type: 'half marathon in 1:45:00', first: '4:59 /km', shows: '8:01 /mi' },
  { item: 0, type: '3 mi 24:00', shows: ['8:00 /mi', '4:58 /km'] },
  { item: 0, type: '8:00 per mile', shows: ['4:58 /km', '3:29:45'] },
  { item: 0, type: '400 m 1:20', first: '3:20 /km', rows: 3 },
  { item: 0, type: '1 mi 6:00', rows: 7 },
  { item: 0, type: '5:75/km', rows: 0 },
  { item: 0, type: 'fast', rows: 0, shows: 'Type a distance and time' },
  { query: '10k followers', rows: 0 },
]
