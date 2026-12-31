// Name of the chord, its degrees, and other ways to write it.
const CHORDS =
  ':1 3 5:maj M major|m:1 b3 5:min - minor|7:1 3 5 b7:dom7|maj7:1 3 5 7:M7 Δ Δ7 j7|m7:1 b3 5 b7:min7 -7|sus4:1 4 5:sus|sus2:1 2 5:|dim:1 b3 b5:° o|aug:1 3 #5:+|5:1 5:|6:1 3 5 6:M6|m6:1 b3 5 6:min6|add9:1 3 5 9:|9:1 3 5 b7 9:|maj9:1 3 5 7 9:M9|m9:1 b3 5 b7 9:min9|m7b5:1 b3 b5 b7:ø ø7 min7b5|dim7:1 b3 b5 bb7:°7 o7|mMaj7:1 b3 5 7:mM7 minmaj7|7sus4:1 4 5 b7:7sus|7b9:1 3 5 b7 b9:|7#9:1 3 5 b7 #9:|aug7:1 3 #5 b7:7#5 +7|6/9:1 3 5 6 9:69|11:1 3 5 b7 9 11:|13:1 3 5 b7 9 13:'
    .split('|')
    .map((l) => l.split(':'))
    .map(([name, degrees, other]) => ({ name, degrees: degrees.split(' '), all: [name, ...other.split(' ')] }))
const SCALE = [0, 2, 4, 5, 7, 9, 11]
const LETTERS = 'CDEFGAB'

const signs = (text) => (text.match(/[#♯]/g) ?? []).length - (text.match(/[b♭]/g) ?? []).length
const pitch = (note) => SCALE[LETTERS.indexOf(note[0])] + signs(note.slice(1))
const pretty = (text) => text.replace(/#/g, '♯').replace(/b/g, '♭')

/** Spell a degree: the seventh of C is a kind of B, never A sharp. */
function note(root, degree) {
  const n = degree.match(/\d+/)[0] - 1
  const letter = LETTERS[(LETTERS.indexOf(root[0]) + n) % 7]
  const off = (((pitch(root) + SCALE[n % 7] + signs(degree) - pitch(letter)) % 12) + 18) % 12 - 6
  return letter + (off < 0 ? 'b' : '#').repeat(Math.abs(off))
}

function row(root, chord, bass) {
  const notes = chord.degrees.map((d) => note(root, d))
  const all = bass ? [bass, ...notes.filter((n) => pitch(n) !== pitch(bass))] : notes
  const name = root + chord.name + (bass ? `/${bass}` : '')
  return { id: name, title: pretty(all.join(' ')), hint: pretty(name), subtitle: `degrees ${pretty(chord.degrees.join(' '))}`, icon: 'music', copy: pretty(all.join(' ')) }
}

function list(query) {
  const q = query.trim().replace(/♯/g, '#').replace(/♭/g, 'b')
  // Three notes or more: which chords have exactly these?
  const typed = q.toUpperCase().split(/[\s,-]+/).map((n) => n[0] + n.slice(1).toLowerCase())
  if (typed.length > 2 && typed.every((n) => /^[A-G](#|b)?$/.test(n))) {
    const key = (notes) => [...new Set(notes.map((n) => (pitch(n) + 12) % 12))].sort().join()
    return typed.flatMap((root, i) => CHORDS.filter((c) => typed.indexOf(root) === i && key(c.degrees.map((d) => note(root, d))) === key(typed)).map((c) => ({ ...row(root, c), title: pretty(root + c.name) + (i ? ` over ${pretty(typed[0])}` : ''), hint: '', copy: pretty(root + c.name) })))
  }
  const [, letter, sign = '', kind, bass] = q.match(/^([a-g])(#|b)?\s*(.*?)(?:\/([a-g][#b]?))?$/i) ?? (q ? [] : [, 'C', '', ''])
  if (!letter) return []
  const root = letter.toUpperCase() + sign
  const exact = CHORDS.find((c) => c.all.includes(kind)) ?? CHORDS.find((c) => c.all.some((a) => a.toLowerCase() === kind.toLowerCase()))
  const low = bass && bass[0].toUpperCase() + bass.slice(1)
  if (kind || bass) return exact ? [row(root, exact, low)] : CHORDS.filter((c) => c.name.toLowerCase().startsWith(kind.toLowerCase())).map((c) => row(root, c, low))
  return CHORDS.map((c) => row(root, c))
}

export default {
  id: 'music-chords',
  title: 'Chord Notes',
  about: 'See the notes of any chord, or name the chord that some notes make.',
  icon: 'music',
  tags: ['Science'],
  items: [
    {
      title: 'Chord Notes',
      keywords: ['music', 'chords', 'major', 'minor', 'seventh', 'piano', 'guitar', 'harmony'],
      run: () => ({ title: 'Chords', placeholder: 'F#m7, Bb, D/F# or notes such as C E G', empty: 'Type a chord such as F#m7 or Bbmaj9, or three notes or more', wait: 0, list }),
    },
  ],
}

export const demo = 'chord notes'
export const tests = [
  { item: 0, rows: 26, first: 'C E G' },
  { item: 0, type: 'F#m7', rows: 1, first: 'F♯ A C♯ E', shows: '1 ♭3 5 ♭7', then: { enter: true, copies: 'F♯ A C♯ E' } },
  { item: 0, type: 'Bbmaj7', first: 'B♭ D F A' },
  { item: 0, type: 'CM7', first: 'C E G B' },
  { item: 0, type: 'bdim7', first: 'B D F A♭' },
  { item: 0, type: 'Cdim7', first: 'C E♭ G♭ B♭♭' },
  { item: 0, type: 'D/F#', first: 'F♯ D A' },
  { item: 0, type: 'E7#9', first: 'E G♯ B D F♯♯' },
  { item: 0, type: 'am', rows: 1, first: 'A C E' },
  { item: 0, type: 'c e g', rows: 1, first: 'C' },
  { item: 0, type: 'A C E G', rows: 2, first: 'Am7', shows: 'C6 over A' },
  { item: 0, type: 'hello', rows: 0, shows: 'Type a chord' },
]
