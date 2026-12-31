const NAMES = 'C C♯/D♭ D D♯/E♭ E F F♯/G♭ G G♯/A♭ A A♯/B♭ B'.split(' ')
const name = (midi) => NAMES[midi % 12].split('/').map((n) => n + (Math.floor(midi / 12) - 1)).join(' / ')
const number = (n, digits) => n.toLocaleString('en', { maximumFractionDigits: digits, useGrouping: false })

function list(query, { prefs }) {
  const a4 = Number(prefs.a4) || 440
  const q = query.trim().toLowerCase()
  const hz = (midi) => a4 * 2 ** ((midi - 69) / 12)
  const row = (midi, title = name(midi), subtitle = '') => ({
    id: `${midi}`,
    title,
    subtitle: subtitle || `MIDI ${midi}`,
    hint: `${number(hz(midi), 2)} Hz`,
    icon: 'music',
    copy: number(hz(midi), 3),
  })

  const [, letter, sign, octave] = q.match(/^([a-g])(#|♯|b|♭)?(-1|\d)?$/) ?? []
  if (letter) {
    const tone = 'c d ef g a b'.indexOf(letter) + (sign ? (/[#♯]/.test(sign) ? 1 : -1) : 0)
    return (octave ? [+octave] : [0, 1, 2, 3, 4, 5, 6, 7, 8]).map((o) => tone + (o + 1) * 12).filter((m) => m >= 0 && m < 128).map((m) => row(m))
  }
  const midi = q.match(/^midi (\d{1,3})$/)?.[1]
  if (midi) return midi < 128 ? [row(+midi)] : []
  const f = q.match(/^(\d+(?:\.\d+)?)\s*(k?)(?:hz)?$/)
  if (f) {
    const exact = 69 + 12 * Math.log2((f[1] * (f[2] ? 1000 : 1)) / a4)
    const near = Math.round(exact)
    const cents = Math.round((exact - near) * 100)
    return near >= 0 && near < 128 ? [row(near, name(near), cents ? `${Math.abs(cents)} cents too ${cents > 0 ? 'high' : 'low'}` : 'in tune')] : []
  }
  return q ? [] : NAMES.map((_, i) => row(60 + i))
}

export default {
  id: 'music-notes-frequency',
  title: 'Note Frequencies',
  about: 'Find the frequency of a musical note, or the note nearest to a frequency.',
  icon: 'music',
  tags: ['Science'],
  prefs: [{ name: 'a4', label: 'Frequency of A4 in Hz', type: 'number', value: 440, optional: true }],
  items: [
    {
      title: 'Note Frequencies',
      keywords: ['music', 'hertz', 'pitch', 'midi', 'cents'],
      run: () => ({ title: 'Notes', placeholder: 'A4, F#3, 440 Hz or midi 60', empty: 'Type a note such as F#3, a frequency from 8 to 12,900 Hz, or midi 60', wait: 0, list }),
    },
  ],
}

export const demo = 'note frequencies'
export const tests = [
  { preview: true, item: 0, rows: 12, first: 'C4', shows: ['261.63 Hz', 'MIDI 60', 'C♯4 / D♭4'] },
  { item: 0, type: 'a4', rows: 1, shows: ['440 Hz', 'MIDI 69'], then: { enter: true, copies: '440' } },
  { item: 0, type: 'F#3', shows: '185 Hz' },
  { item: 0, type: 'Cb4', first: 'B3', shows: '246.94 Hz' },
  { item: 0, type: 'e', rows: 9, first: 'E0', shows: ['20.6 Hz', '82.41 Hz'] },
  { item: 0, type: '442 hz', first: 'A4', shows: '8 cents too high' },
  { item: 0, type: '1 khz', first: 'B5', shows: '21 cents too high' },
  { item: 0, type: 'midi 21', first: 'A0', shows: '27.5 Hz' },
  { prefs: { a4: 432 }, item: 0, type: 'A3', shows: '216 Hz' },
  { item: 0, type: '5', rows: 0, shows: 'Type a note' },
  { item: 0, type: 'hello', rows: 0 },
]
