const PREFIX = { m: 1e-3, k: 1e3 }

const time = (hours) => {
  const minutes = Math.round(hours * 60)
  if (minutes >= 2880) return `${+(hours / 24).toFixed(1)} days`
  return [minutes >= 60 && `${Math.floor(minutes / 60)} h`, minutes % 60 && `${minutes % 60} min`].filter(Boolean).join(' ') || 'Under a minute'
}

function rows(query) {
  const v = {}
  // 10,000 mAh is ten thousand, 3,7 V is a decimal comma.
  query = query.replace(/,(?=\d{3}(?!\d))/g, '').replace(/(\d),(\d)/g, '$1.$2')
  for (const [, number, prefix, unit] of query.matchAll(/(\d*\.?\d+)\s*([mk]?)(ah|wh|a|w|v)\b/gi)) v[unit.toLowerCase()] = number * (PREFIX[prefix.toLowerCase()] ?? 1)
  // Amp hours and watts, or watt hours and amps, need the voltage to meet.
  const stored = v.wh ?? v.ah * v.v
  const hours = v.ah && v.a ? v.ah / v.a : stored / (v.w ?? v.a * v.v)
  if ((v.ah || v.wh) && (v.a || v.w) && !hours) throw new Error('Add the battery voltage, such as 3.7V, to combine mAh with watts')
  if (!Number.isFinite(hours)) return []
  const row = (hint, share, subtitle) => ({ id: hint, title: time(hours * share), subtitle, hint, icon: 'clock', copy: time(hours * share) })
  return [row('Realistic', 0.8, '80% of the capacity: some is lost to heat, cold and age'), row('At best', 1, '100% of the capacity')]
}

export default {
  id: 'battery-life',
  title: 'Battery Life',
  about: 'How long a battery lasts, from its capacity and the current or power used.',
  icon: '🔋',
  tags: ['Science'],
  items: [
    {
      title: 'Battery Life',
      keywords: ['mah', 'runtime', 'capacity', 'power bank', 'watt hours'],
      run: () => ({ title: 'Battery Life', placeholder: '3000 mAh 150 mA', empty: 'Type capacity and use: 3000 mAh 150 mA, 50 Wh 8 W, or 10000 mAh 3.7 V 5 W', wait: 0, list: rows }),
    },
  ],
  sources: [{ title: 'Battery Life', match: /^(\d*\.)?\d+ ?m?[aw]h( ?(\d*\.)?\d+ ?v)?( at|,)? (\d*\.)?\d+ ?[mk]?[aw]$/i, top: true, search: rows }],
}

export const demo = '3000 mAh 150 mA'
export const tests = [
  { query: '3000 mAh 150 mA', rows: 2, first: '16 h', shows: ['20 h', '80% of the capacity'], preview: true, then: { pick: 1, copies: '20 h' } },
  { item: 0, type: '50Wh 8W', first: '5 h', shows: '6 h 15 min' },
  { item: 0, type: '10000 mAh 3.7V 5W', first: '5 h 55 min', shows: '7 h 24 min' },
  { item: 0, type: '10,000 mAh 3,7 V 5 W', first: '5 h 55 min' },
  { item: 0, type: '220 mAh 10 ma', shows: '22 h' },
  { item: 0, type: '2.4Ah 1mA', first: '80 days', shows: '100 days' },
  { item: 0, type: '1000 mAh 5W', fails: 'Add the battery voltage' },
  { item: 0, type: '3000 mAh', rows: 0, shows: 'Type capacity and use' },
  { query: '3000 mAh battery', rows: 0 },
]
