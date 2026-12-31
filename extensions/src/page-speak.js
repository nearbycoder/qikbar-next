/** Kept, because Chrome forgets the end of a text whose object is gone. */
let queue = []

/** Pieces of up to about 200 characters, cut at sentences: browsers go silent in the middle of longer ones. */
const pieces = (text) => text.replace(/\s+/g, ' ').match(/.{1,200}[.!?…。！？]["”’)]*(?=\s|$)|.{1,200}[,;:](?=\s)|.{1,200}(?=\s|$)|.{1,200}/g)?.map((p) => p.trim()).filter(Boolean) ?? []

function speak(text, rate) {
  speechSynthesis.cancel()
  queue = pieces(text).map((piece) => Object.assign(new SpeechSynthesisUtterance(piece), { rate, lang: document.documentElement.lang }))
  for (const part of queue) speechSynthesis.speak(part)
  // Chrome goes on reading after the page is gone.
  addEventListener('pagehide', () => speechSynthesis.cancel(), { once: true })
}

export default {
  id: 'page-speak',
  title: 'Read Aloud',
  about: 'Hear the selected text, or the whole article, in your browser’s voice.',
  icon: 'volume',
  tags: ['Page'],
  prefs: [{ name: 'rate', label: 'Speed', type: 'select', value: '1', options: ['0.75', '1', '1.25', '1.5', '2'] }],
  items: [
    {
      title: 'Read Aloud',
      keywords: ['speak', 'text to speech', 'tts', 'listen', 'voice', 'selection', 'narrate'],
      run({ selection, prefs }) {
        if (!window.speechSynthesis) throw new Error('This browser can’t read aloud')
        const text = selection.trim() || (document.querySelector('article') ?? document.querySelector('main') ?? document.body).innerText.trim()
        if (!text) throw new Error('There is no text to read')
        speak(text, +prefs.rate)
        return { toast: selection.trim() ? 'Reading the selection' : 'Reading the page. Select text to hear only that.' }
      },
    },
    {
      title: 'Stop Reading Aloud',
      icon: 'stop',
      keywords: ['silence', 'quiet', 'speak', 'voice'],
      quiet: true,
      run() {
        window.speechSynthesis?.cancel()
        return { toast: 'Stopped' }
      },
    },
  ],
}

export const demo = 'read aloud'

const said = ({ document }) => document.title.split('|')
const before = ({ window, document }) => {
  document.title = ''
  document.documentElement.lang = 'en'
  Object.assign(window, {
    speechSynthesis: { cancel: () => (document.title = ''), speak: (u) => (document.title += (document.title && '|') + u.text + (u.rate === 1 ? '' : ` at ${u.rate}`)) },
    SpeechSynthesisUtterance: class { constructor(text) { this.text = text } },
  })
}
const html = '<nav>Menu</nav><article>Bees sleep at night, in the hive or in a flower, and some of them hold on to a leaf with their jaws while they do so. They rest for five to eight hours a day. Older bees sleep longer than young ones, which nap at any time.</article>'
export const tests = [
  { html, before, item: 0, shows: 'Reading the page', check: (page) => said(page).length === 2 && said(page)[0].endsWith('hours a day.') && said(page)[1].startsWith('Older bees'), then: { item: 1, shows: 'Stopped', check: ({ document }) => document.title === '' } },
  { html, before, selection: ' Older bees ', prefs: { rate: '1.5' }, item: 0, shows: 'Reading the selection', check: (page) => said(page).join() === 'Older bees at 1.5' },
  { before, selection: 'Bees', item: 0, check: ({ window, document }) => (window.dispatchEvent(new window.Event('pagehide')), document.title === '') },
  { before, item: 0, fails: 'no text to read' },
  { html, item: 0, before: ({ window }) => void (window.speechSynthesis = undefined), fails: 'can’t read aloud' },
]
