const TEMPOS = [[60, 'Largo'], [76, 'Adagio'], [108, 'Andante'], [120, 'Moderato'], [156, 'Allegro'], [176, 'Vivace'], [200, 'Presto'], [Infinity, 'Prestissimo']]

const view = () => {
  let taps = []
  let last = ''
  return {
    title: 'Tap Tempo',
    placeholder: 'Tap any letter or the space bar to the beat',
    empty: 'Tap a key in time with the music. It starts over after a pause of 3 seconds.',
    wait: 0,
    // Every key changes the text, so every call after the first is a tap.
    list(query) {
      if (query !== last) {
        const now = performance.now()
        taps = [...taps.filter(() => now - taps.at(-1) < 3000), now].slice(-32)
      }
      last = query
      if (!taps.length) return []
      if (taps.length < 2) return [{ title: 'Keep tapping', icon: 'heart', run: () => false }]
      const beat = (taps.at(-1) - taps[0]) / (taps.length - 1)
      const bpm = 60000 / beat
      const row = (title, subtitle, copy) => ({ id: subtitle, title, subtitle, icon: 'heart', copy })
      return [
        { ...row(`${Math.round(bpm)} BPM`, TEMPOS.find(([max]) => bpm < max)[1], String(Math.round(bpm))), id: 'bpm', hint: `${taps.length} taps` },
        row(`${bpm.toFixed(1)} BPM`, 'with a decimal', bpm.toFixed(1)),
        row(`${Math.round(beat)} ms`, 'for each beat, as a delay time', String(Math.round(beat))),
      ]
    },
  }
}

export default {
  id: 'tempo-tap',
  title: 'Tap Tempo',
  about: 'Tap a key to the beat and read the tempo in BPM.',
  icon: 'heart',
  tags: ['Fun'],
  items: [{ title: 'Tap Tempo', keywords: ['bpm', 'beats per minute', 'music', 'rhythm', 'tempo tap', 'metronome'], run: view }],
}

export const demo = 'tap tempo'
export const tests = [
  { item: 0, rows: 0, shows: 'Tap a key' },
  {
    item: 0,
    then: [
      { type: ' ', first: 'Keep tapping', wait: 500 },
      { type: '  ', first: '120 BPM', shows: ['Allegro', '2 taps', '500 ms'], wait: 600 },
      // Three taps in 1100 ms are 550 ms each.
      { type: '  x', first: '109 BPM', shows: ['109.1 BPM', '550 ms', 'Moderato'] },
      { enter: true, copies: '109' },
    ],
  },
  { item: 0, then: [{ type: 'a', wait: 500 }, { type: 'ab', wait: 3500 }, { type: 'abc', first: 'Keep tapping' }] },
]
