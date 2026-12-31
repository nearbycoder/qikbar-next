// A prompt is one line of each: 15 × 15 × 15 = 3,375 stories.
const WHO = `A retired locksmith
A night-shift baker
A lighthouse keeper’s daughter
A translator who has begun to lie
A clockmaker with a jealous rival
A ghost with stage fright
An apprentice mapmaker
A detective afraid of silence
The last tram driver in the city
A beekeeper on the run
A child who never forgets a face
A robot in its final week of service
A twin raised in another country
A chef without a sense of taste
An astronomer who sold her telescope`.split('\n')
const WHAT = `finds a letter dated tomorrow
inherits a house with one room too many
is mistaken for someone famous
must return a stolen painting before dawn
hears their own voice on an old tape
wins a bet they never made
befriends the person they were sent to stop
opens a door that was painted over
wakes up knowing a new language
loses a day that everyone else remembers
receives a key and no explanation
agrees to tell the truth for one week
discovers a garden that blooms in snow
is asked to write a stranger’s eulogy
finds the same photograph in every home`.split('\n')
const TWIST = `and only the dog seems to know why
but the storm has cut off the road
while the whole town is at a wedding
and has one hour to decide
but someone has already been there
and the price is a memory
while pretending to be a tourist
but nobody else can see it
and it happens again the next day
while the river keeps rising
but the instructions are in their own handwriting
and an old friend offers to help
but the clocks have stopped
and a promise makes it impossible to tell anyone
while the radio plays a song from their childhood`.split('\n')

const pick = (list) => list[Math.floor(Math.random() * list.length)]

const view = () => ({
  title: 'Writing Prompts',
  placeholder: 'Filter these prompts',
  empty: 'None of these prompts match',
  list: Array.from({ length: 12 }, (_, i) => {
    const title = `${pick(WHO)} ${pick(WHAT)}, ${pick(TWIST)}.`
    return { id: String(i), title, icon: 'edit', copy: title }
  }),
  actions: [{ title: 'New Prompts', icon: 'refresh', run: (ctx) => (ctx.render(view()), false) }],
})

export default {
  id: 'writing-prompts',
  title: 'Writing Prompts',
  about: 'First lines for a story: a character, a problem and a complication.',
  icon: 'edit',
  tags: ['Fun'],
  items: [{ title: 'Get Writing Prompts', keywords: ['story', 'idea', 'fiction', 'creative', 'inspiration'], run: view }],
}

export const demo = 'writing prompts'
const sentence = /^(A|An|The) .+, (and|but|while) .+\.$/i
export const tests = [
  { item: 0, rows: 12, check: ({ rows }) => rows.every((r) => sentence.test(r.title)), then: { pick: 0, copies: sentence } },
  { item: 0, then: { action: 'New Prompts', rows: 12, closed: false } },
  { item: 0, type: 'submarine', rows: 0, shows: 'None of these prompts match' },
]
