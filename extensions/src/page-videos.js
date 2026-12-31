/** The video people mean: the one that plays, or else the largest. */
const main = () => [...document.querySelectorAll('video')].sort((a, b) => a.paused - b.paused || b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0]
const all = () => document.querySelectorAll('video, audio')

function rows(query) {
  if (!all()[0]) return []
  const first = main() ?? all()[0]
  const speed = first.playbackRate
  const typed = +query.replace(/x|×/, '')
  const rate = (n) => ({
    id: String(n),
    title: `Speed ${n}×`,
    hint: n === speed ? 'Now' : undefined,
    icon: 'play',
    run() {
      // Players for songs or ads may share the page, and people want one speed.
      for (const v of all()) v.playbackRate = n
      return { toast: `Playing at ${n}×` }
    },
  })
  if (typed) return typed >= 0.1 && typed <= 16 ? [rate(typed)] : []
  const list = [
    { title: first.paused ? 'Play' : 'Pause', icon: first.paused ? 'play' : 'pause', run: () => (first.paused ? first.play() : first.pause()) },
    ...[1.25, 1.5, 1.75, 2, 1, 0.75, 0.5].map(rate),
    main() && {
      title: 'Picture in Picture',
      icon: 'video',
      async run() {
        if (!first.requestPictureInPicture) throw new Error('This browser has no picture in picture')
        first.disablePictureInPicture = false
        await (document.pictureInPictureElement ? document.exitPictureInPicture() : first.requestPictureInPicture())
      },
    },
    { title: first.loop ? 'Stop Looping' : 'Loop', icon: 'refresh', run: () => ((first.loop = !first.loop), { toast: first.loop ? 'Loop on' : 'Loop off' }) },
    { title: first.muted ? 'Unmute' : 'Mute', icon: 'volume', run: () => void (first.muted = !first.muted) },
    { title: first.controls ? 'Hide Player Controls' : 'Show Player Controls', icon: 'settings', run: () => void (first.controls = !first.controls) },
    { title: 'Start Over', icon: 'undo', run: () => void (first.currentTime = 0) },
  ].filter(Boolean)
  return list.filter((r) => r.title.toLowerCase().includes(query.trim().toLowerCase()))
}

export default {
  id: 'page-videos',
  title: 'Video Controls',
  about: 'Change the speed of videos on the page, loop them or watch picture in picture.',
  icon: 'video',
  tags: ['Page'],
  items: [
    {
      title: 'Video Controls',
      keywords: ['speed', 'playback', 'faster', 'slower', 'loop', 'picture in picture', 'pip', 'mute', 'audio'],
      run: () => ({ title: 'Video', placeholder: 'Find a control, or type a speed such as 2.5', empty: 'Nothing here. The page needs a video of its own, and speeds go from 0.1 to 16.', wait: 0, list: rows }),
    },
  ],
}

export const demo = 'video controls'

const html = '<video id="a"></video><video id="b"></video>'
const before = ({ document }) => {
  for (const [id, paused, width] of [['a', true, 900], ['b', false, 300]]) {
    const v = document.getElementById(id)
    Object.defineProperties(v, { paused: { value: paused, writable: true }, clientWidth: { value: width }, clientHeight: { value: 100 } })
    v.pause = () => void (v.paused = true)
    v.requestPictureInPicture = async () => (document.title = id)
  }
}
const video = ({ document }, id = 'b') => document.getElementById(id)
export const tests = [
  { html, before, item: 0, rows: 13, first: 'Pause', then: [{ pick: 'Speed 1.5×', preview: true, shows: 'Playing at 1.5×', check: (page) => video(page).playbackRate === 1.5 && video(page, 'a').playbackRate === 1.5 }, { item: 0, pick: 'Loop', shows: 'Loop on', check: (page) => video(page).loop && !video(page, 'a').loop }] },
  { html, before, item: 0, type: '2.5x', rows: 1, then: { pick: 0, check: (page) => video(page).playbackRate === 2.5 } },
  { html, before, item: 0, type: 'pic', pick: 0, check: ({ document }) => document.title === 'b' },
  { html, before, item: 0, pick: 'Pause', check: (page) => video(page).paused },
  { html, before, item: 0, pick: 'Mute', check: (page) => video(page).muted },
  { html, before, item: 0, pick: 'Show Player Controls', check: (page) => video(page).controls, then: { item: 0, pick: 'Hide Player Controls', check: (page) => !video(page).controls } },
  { html, before, item: 0, type: '40', rows: 0, shows: 'from 0.1 to 16' },
  { html: '<p>No video</p>', item: 0, rows: 0, shows: 'needs a video of its own' },
]
