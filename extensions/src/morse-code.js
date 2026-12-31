// The letters, then digits and signs, as in ITU-R M.1677-1. ! $ & ; _ are not in it but widely used.
const CODES =
  'A.- B-... C-.-. D-.. E. F..-. G--. H.... I.. J.--- K-.- L.-.. M-- N-. O--- P.--. Q--.- R.-. S... T- U..- V...- W.-- X-..- Y-.-- Z--.. 1.---- 2..--- 3...-- 4....- 5..... 6-.... 7--... 8---.. 9----. 0----- ..-.-.- ,--..-- :---... ?..--.. \'.----. --....- /-..-. (-.--. )-.--.- ".-..-. =-...- +.-.-. @.--.-. !-.-.-- &.-... ;-.-.-. _..--.- $...-..-'
const TO = new Map(CODES.split(' ').map((c) => [c[0], c.slice(1)]))
const FROM = new Map([...TO].map(([c, code]) => [code, c]))

const encode = (text) =>
  text
    .normalize('NFD')
    .replace(/\p{M}|[’‘]/gu, (c) => (/\p{M}/u.test(c) ? '' : "'"))
    .toUpperCase()
    .trim()
    .split(/\s+/)
    .map((word) => [...word].map((c) => TO.get(c) ?? '#').join(' '))
    .join(' / ')

const decode = (code) =>
  code
    .trim()
    .split(/\s*[/|]\s*|\s{3,}/)
    .map((word) => word.split(/\s+/).map((c) => FROM.get(c) ?? '#').join(''))
    .join(' ')

/** 20 words a minute: a dot is 60 ms, a dash three, a pause between letters three, between words seven. */
function play(code, signal) {
  const audio = new AudioContext()
  const tone = audio.createOscillator()
  const gain = audio.createGain()
  tone.frequency.value = 600
  gain.gain.value = 0
  tone.connect(gain).connect(audio.destination)
  let at = audio.currentTime + 0.1
  for (const c of code.replaceAll(' / ', '/')) {
    const length = { '.': 0.06, '-': 0.18 }[c]
    if (length) {
      gain.gain.setTargetAtTime(0.3, at, 0.004)
      gain.gain.setTargetAtTime(0, at + length, 0.004)
      at += length + 0.06
    } else at += c === '/' ? 0.36 : 0.12
  }
  tone.start()
  tone.stop(at)
  tone.onended = () => audio.close()
  signal.addEventListener('abort', () => audio.state === 'closed' || tone.stop())
}

function rows(text) {
  const morse = text.replace(/[•·∙]/g, '.').replace(/[−–—_]/g, '-')
  const back = /^[\s./|-]+$/.test(morse) && /[.-]/.test(morse)
  const code = back ? morse.trim() : encode(text)
  const copy = back ? decode(morse) : code
  return [
    {
      id: 'answer',
      title: copy.slice(0, 280),
      subtitle: copy.includes('#') ? '# marks what Morse code has no sign for' : back ? 'Text' : 'Morse code, / between words',
      icon: 'text',
      copy,
      actions: [{ title: 'Play Sound', icon: 'volume', run: (ctx) => (play(code, ctx.signal), false) }],
    },
  ]
}

export default {
  id: 'morse-code',
  title: 'Morse Code',
  about: 'Translate text to Morse code and back, and listen to it.',
  icon: 'volume',
  tags: ['Language'],
  items: [
    {
      title: 'Translate Morse Code',
      keywords: ['dots', 'dashes', 'sos', 'telegraph', 'cw', 'decode'],
      run: ({ selection }) => ({
        title: 'Morse Code',
        placeholder: 'Text or ... --- ...',
        empty: 'Type text, or dots and dashes with spaces between letters',
        wait: 0,
        list: (query) => ((query ||= selection).trim() ? rows(query) : []),
      }),
    },
  ],
  sources: [{ title: 'Morse Code', match: /^[.-]{1,6}( [.-]{1,6}| \/)+$/, search: (query) => rows(query).filter((r) => !r.title.includes('#')) }],
}

export const demo = '... --- ...'

const audio = (page) => {
  const played = (page.window.played = [])
  const node = () => ({ connect: (x) => x, frequency: {}, gain: { setTargetAtTime: (v, at) => played.push([v, Math.round(at * 1000)]) }, start() {}, stop: (at) => played.push(at && Math.round(at * 1000)) })
  page.window.AudioContext = class {
    currentTime = 0
    createOscillator = node
    createGain = node
  }
}
export const tests = [
  { item: 0, rows: 0, shows: 'Type text' },
  { item: 0, type: 'SOS, Zoë 5!', first: '... --- ... --..-- / --.. --- . / ..... -.-.--', then: { pick: 0, copies: '... --- ... --..-- / --.. --- . / ..... -.-.--' } },
  { item: 0, type: '.... . .-.. .-.. --- / .-- --- .-. .-.. -..', first: 'HELLO WORLD' },
  { item: 0, type: '•— −••• ........', first: 'AB#', shows: '# marks' },
  // A (dot, dash) and T (dash): 100, 220, then 3 units later 580.
  { before: audio, item: 0, type: 'at', action: 'Play Sound', closed: false, check: ({ window }) => JSON.stringify(window.played) === '[[0.3,100],[0,160],[0.3,220],[0,400],[0.3,580],[0,760],820]' },
  { query: '... --- ...', rows: 1, first: 'SOS' },
  { item: 0, type: 'Meet me at noon', preview: true, rows: 1, first: '-- . . - / -- . / .- - / -. --- --- -.' },
  { query: '-', rows: 0 },
  { query: '...', rows: 0 },
]
