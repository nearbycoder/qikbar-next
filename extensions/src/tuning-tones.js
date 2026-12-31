const NOTES = 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')
// Low strings first. The number after a note is its octave: A4 is the A above middle C.
const TUNINGS = `Guitar:E2 A2 D3 G3 B3 E4
Guitar, drop D:D2 A2 D3 G3 B3 E4
Bass:E1 A1 D2 G2
Ukulele:G4 C4 E4 A4
Violin:G3 D4 A4 E5
Viola:C3 G3 D4 A4
Cello:C2 G2 D3 A3
Mandolin:G3 D4 A4 E5
Banjo, open G:G4 D3 G3 B3 D4`

const hertz = (note, a4) => a4 * 2 ** ((NOTES.indexOf(note.slice(0, -1)) - 9) / 12 + +note.at(-1) - 4)

let audio
const stop = () => {
  audio?.close()
  audio = undefined
}

function play(frequency) {
  stop()
  audio = new AudioContext()
  const tone = audio.createOscillator()
  const volume = audio.createGain()
  // A triangle has overtones, so small speakers can play the low strings too.
  tone.type = 'triangle'
  tone.frequency.value = frequency
  volume.gain.setValueAtTime(0.5, audio.currentTime)
  volume.gain.linearRampToValueAtTime(0, audio.currentTime + 4)
  tone.connect(volume).connect(audio.destination)
  tone.start()
  tone.stop(audio.currentTime + 4)
}

export default {
  id: 'tuning-tones',
  title: 'Tuning Tones',
  about: 'Hear the note of each string to tune a guitar, ukulele, violin and more.',
  icon: 'volume',
  tags: ['Fun'],
  prefs: [{ name: 'a4', label: 'Concert pitch, A4 in Hz', type: 'number', value: 440, help: 'Orchestras often use 442 or 443.' }],
  items: [
    {
      title: 'Tune an Instrument',
      keywords: ['tuner', 'tuning', 'guitar', 'bass', 'ukulele', 'violin', 'cello', 'banjo', 'pitch'],
      run: ({ prefs }) => ({
        title: 'Tuning Tones',
        placeholder: 'Instrument or note',
        onClose: stop,
        list: ['Any instrument:A4', ...TUNINGS.split('\n')].flatMap((line) => {
          const [section, notes] = line.split(':')
          return notes.split(' ').map((note, i, all) => {
            const hz = hertz(note, prefs.a4 || 440)
            return {
              id: section + i,
              section,
              title: note,
              subtitle: all[1] ? `String ${all.length - i}` : 'Concert pitch',
              icon: 'play',
              hint: `${hz.toFixed(2)} Hz`,
              run: () => (play(hz), false),
              actions: [{ title: 'Copy Frequency', icon: 'copy', run: () => ({ copy: hz.toFixed(2) }) }],
            }
          })
        }),
      }),
    },
  ],
}

export const demo = 'tune guitar'

const tone = { frequency: {}, connect: (x) => x, start() {}, stop() {} }
const before = ({ window }) =>
  void Object.assign(window, {
    AudioContext: class {
      currentTime = 0
      createOscillator = () => tone
      createGain = () => ({ connect() {}, gain: { setValueAtTime() {}, linearRampToValueAtTime() {} } })
      close() {}
    },
  })
export const tests = [
  {
    before, item: 0, rows: 42, first: 'A4', shows: ['440.00 Hz', '82.41 Hz', '329.63 Hz', '41.20 Hz'],
    then: { type: 'ukulele', rows: 4, first: 'G4', shows: ['String 4', '392.00 Hz', '261.63 Hz'] },
  },
  { before, item: 0, type: 'violin', pick: 'E5', closed: false, check: () => tone.frequency.value.toFixed(2) === '659.26' },
  { prefs: { a4: 442 }, item: 0, type: 'cello', pick: 'A3', action: 'Copy Frequency', copies: '221.00' },
]
