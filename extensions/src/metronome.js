let stop
function start(ctx, bpm, beats) {
  if (!(bpm >= 20 && bpm <= 300)) throw new Error('Choose a tempo from 20 to 300 beats a minute')
  stop?.()
  const audio = new AudioContext()
  let next = audio.currentTime + 0.1
  let n = 0
  // Hidden tabs run timers once a second, so clicks are planned two seconds ahead.
  const plan = () => {
    for (; next < audio.currentTime + 2; next += 60 / bpm) {
      const tone = audio.createOscillator()
      const volume = audio.createGain()
      tone.frequency.value = n++ % beats === 0 ? 1500 : 1000
      volume.gain.setValueAtTime(0.5, next)
      volume.gain.exponentialRampToValueAtTime(0.001, next + 0.05)
      tone.connect(volume).connect(audio.destination)
      tone.start(next)
      tone.stop(next + 0.05)
    }
  }
  plan()
  const timer = setInterval(plan, 500)
  const toast = ctx.toast({ title: `Metronome: ${bpm} BPM`, time: 0, action: { title: 'Stop', run: () => stop?.() } })
  stop = () => {
    clearInterval(timer)
    audio.close()
    toast.hide()
    stop = undefined
  }
}

export default {
  id: 'metronome',
  title: 'Metronome',
  about: 'Keep time at any tempo, with an accent on the first beat of the bar.',
  icon: 'music',
  tags: ['Fun'],
  items: [
    {
      title: 'Start Metronome',
      keywords: ['bpm', 'tempo', 'beat', 'click', 'practice'],
      args: [
        { name: 'bpm', placeholder: 'Beats a minute (100)', type: 'number', optional: true },
        { name: 'beats', options: ['4 beats a bar', '3 beats a bar', '2 beats a bar', '6 beats a bar', 'No accent'], optional: true },
      ],
      run: (ctx) => start(ctx, Number(ctx.args.bpm || 100), parseInt(ctx.args.beats)),
    },
    {
      title: 'Stop Metronome',
      icon: 'stop',
      quiet: true,
      run() {
        if (!stop) return { toast: 'The metronome is not running' }
        stop()
      },
    },
  ],
  sources: [
    {
      match: /^(metronome \d{2,3}( ?bpm)?|\d{2,3} ?bpm)$/i,
      top: true,
      search(query) {
        const bpm = +query.match(/\d+/)[0]
        return bpm >= 20 && bpm <= 300 ? [{ id: 'start', title: `Start metronome at ${bpm} BPM`, icon: 'play', run: (ctx) => start(ctx, bpm, 4) }] : []
      },
    },
  ],
}

export const demo = 'metronome 90'

/** Records when each click starts, and how high it is. */
const before = ({ window }) =>
  void Object.assign(window, {
    clicks: [],
    AudioContext: class {
      currentTime = 0
      createOscillator = () => ({ frequency: {}, connect: (x) => x, stop() {}, start(at) { window.clicks.push([+at.toFixed(3), this.frequency.value]) } })
      createGain = () => ({ connect() {}, gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} } })
      close = () => void window.clicks.push('closed')
    },
  })
export const tests = [
  {
    before, item: 0, args: { bpm: 120, beats: '3 beats a bar' }, shows: 'Metronome: 120 BPM',
    check: ({ window }) => JSON.stringify(window.clicks) === '[[0.1,1500],[0.6,1000],[1.1,1000],[1.6,1500]]',
    then: { item: 1, hides: '120 BPM', check: ({ window }) => window.clicks.at(-1) === 'closed' },
  },
  { before, item: 0, args: { beats: 'No accent' }, shows: '100 BPM', check: ({ window }) => window.clicks.every((c) => c[1] === 1000), then: { item: 1 } },
  { item: 0, args: { bpm: 5 }, fails: 'from 20 to 300' },
  { item: 1, shows: 'not running' },
  { before, query: '90 bpm', first: 'Start metronome at 90 BPM', then: [{ pick: 0, shows: 'Metronome: 90 BPM' }, { item: 1 }] },
  { query: 'metronome 72', rows: 1 },
  { query: 'metronome 999', rows: 0 },
  { query: '90', rows: 0 },
]
