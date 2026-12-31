let stop
async function play(ctx, name, url) {
  stop?.()
  const audio = new Audio(url)
  const toast = ctx.toast({ title: `Playing ${name}`, time: 0, action: { title: 'Stop', run: () => stop?.() } })
  const mine = () => {
    // Without a source the browser also ends the download.
    audio.pause()
    audio.removeAttribute('src')
    toast.hide()
    stop = undefined
  }
  stop = mine
  try {
    await audio.play()
  } catch {
    // Stopped, or another station was chosen, while this one was still loading.
    if (stop !== mine) return
    stop()
    throw new Error(`${name} can’t be played right now. Try another station.`)
  }
}

export default {
  id: 'radio-stations',
  title: 'Internet Radio',
  about: 'Search thousands of radio stations and listen while you browse this page.',
  icon: 'volume',
  tags: ['Live'],
  items: [
    {
      title: 'Listen to Radio',
      keywords: ['station', 'stream', 'music', 'jazz', 'news', 'live'],
      run: () => ({
        title: 'Radio Stations',
        placeholder: 'Station or style, such as jazz',
        empty: 'No stations found',
        wait: 400,
        async list(query, { signal }) {
          const q = encodeURIComponent(query.trim().toLowerCase())
          const find = (key) =>
            fetch(`https://all.api.radio-browser.info/json/stations/search?limit=30&hidebroken=true&is_https=true&order=clickcount&reverse=true&${key}=${q}`, { signal }).then((res) => {
              if (!res.ok) throw new Error('Radio Browser is not answering. Try again in a minute.')
              return res.json()
            })
          const all = (await Promise.all(q ? [find('name'), find('tag')] : [find('name')])).flat()
          // Browsers other than Safari can't play HLS streams by themselves.
          const stations = new Map(all.filter((s) => !s.hls && s.name.trim()).map((s) => [s.stationuuid, s]))
          return [...stations.values()].map((s) => ({
            id: s.stationuuid,
            title: s.name.trim().slice(0, 100),
            subtitle: [s.country, ...s.tags.split(',').slice(0, 3)].filter(Boolean).join(', '),
            icon: 'play',
            hint: s.bitrate ? `${s.bitrate} kbit/s` : undefined,
            run: (ctx) => play(ctx, s.name.trim(), s.url_resolved || s.url),
            actions: /^https?:/.test(s.homepage) ? [{ title: 'Open Website', icon: 'external', run: (ctx) => ctx.go(s.homepage) }] : [],
          }))
        },
      }),
    },
    {
      title: 'Stop Radio',
      icon: 'stop',
      quiet: true,
      run() {
        if (!stop) return { toast: 'The radio is off' }
        stop()
      },
    },
  ],
}

export const demo = 'listen to radio'
export const live = 'https://all.api.radio-browser.info/json/stations/search?limit=1&name=jazz'

const station = (id, name, more) => ({ stationuuid: id, name, url_resolved: `https://radio.example/${id}`, homepage: 'https://radio.example', country: 'Brazil', tags: 'jazz,smooth jazz', bitrate: 128, hls: 0, ...more })
const API = 'https://all.api.radio-browser.info/json/stations/search?limit=30&hidebroken=true&is_https=true&order=clickcount&reverse=true&'
const mock = {
  [API + 'name=jazz']: [station('a', ' Smooth Lounge '), station('h', 'HLS', { hls: 1 })],
  [API + 'tag=jazz']: [station('a', ' Smooth Lounge '), station('b', 'Off Air', { bitrate: 0, homepage: '', tags: '' })],
  [API + 'name=zzz']: [],
  [API + 'tag=zzz']: [],
  [API + 'name=']: [station('c', 'Popular')],
}
const log = []
const before = ({ window }) => {
  log.length = 0
  Object.assign(window, {
    Audio: class {
      constructor(src) { this.src = src }
      async play() {
        if (this.src.endsWith('b')) throw new DOMException('no', 'NotSupportedError')
        log.push('play')
      }
      pause() { log.push('pause') }
      removeAttribute() {}
    },
  })
}
export const tests = [
  {
    before, mock, item: 0, first: 'Popular',
    then: [
      { type: 'Jazz', rows: 2, first: 'Smooth Lounge', shows: ['Brazil, jazz, smooth jazz', '128 kbit/s'] },
      { pick: 0, shows: 'Playing Smooth Lounge', check: () => log.join() === 'play' },
      { item: 1, hides: 'Playing', check: () => log.join() === 'play,pause' },
    ],
  },
  { before, mock, item: 0, type: 'jazz', pick: 'Off Air', fails: 'Off Air can’t be played', hides: 'Playing' },
  { mock, item: 0, type: 'jazz', action: 'Website', opens: 'https://radio.example' },
  { mock, item: 0, type: 'zzz', rows: 0, shows: 'No stations found' },
  { item: 1, shows: 'The radio is off' },
  { mock: { 'https:': 502 }, item: 0, fails: 'Radio Browser is not answering' },
  {
    before,
    mock: {
      [API + 'name=jazz']: [
        station('j1', 'Late Night Jazz', { country: 'France', tags: 'jazz,cool jazz,night' }),
        station('j2', 'Jazz Harbor', { country: 'The Netherlands', tags: 'jazz,swing', bitrate: 192 }),
        station('j3', 'Piano Jazz Room', { country: 'Germany', tags: 'jazz,piano,instrumental' }),
        station('j4', 'Bossa and Jazz', { tags: 'jazz,bossa nova' }),
        station('j5', 'Classic Jazz 24', { country: 'Canada', tags: 'jazz,classics', bitrate: 320 }),
      ],
      [API + 'tag=jazz']: [],
      [API + 'name=']: [],
    },
    item: 0,
    then: [{ type: 'jazz', rows: 5 }, { pick: 0, shows: 'Playing Late Night Jazz', preview: true }, { item: 1, hides: 'Playing' }],
  },
]
