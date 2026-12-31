const CONFIDENCE = [
  { title: '95% confidence', value: '1.959964' },
  { title: '90% confidence', value: '1.644854' },
  { title: '99% confidence', value: '2.575829' },
]
const people = { name: 'people', placeholder: 'People in total (any number)', type: 'number', optional: true }
const confidence = { name: 'z', options: CONFIDENCE, optional: true }

const total = (text) => {
  const n = text ? +text : Infinity
  if (!(n >= 1)) throw new Error('The total number of people must be 1 or more')
  return n
}
const about = (z, n) => `${CONFIDENCE.find((c) => c.value === z).title}, ${n < Infinity ? `${n.toLocaleString()} people` : 'any number of people'}`

export default {
  id: 'sample-size',
  title: 'Survey Sample Size',
  about: 'How many answers a survey needs, or how exact the ones you have are.',
  icon: 'users',
  tags: ['Math'],
  items: [
    {
      title: 'Survey Sample Size',
      keywords: ['respondents', 'poll', 'confidence', 'how many answers', 'population'],
      args: [{ name: 'margin', placeholder: 'Margin in % (5)', type: 'number', optional: true }, people, confidence],
      run({ args }) {
        const margin = +(args.margin || 5)
        if (!(margin > 0 && margin < 50)) throw new Error('Enter a margin of error between 0 and 50 percent')
        const n = total(args.people)
        const list = [...new Set([margin, 1, 2, 3, 5, 10])].map((m) => {
          // Half says yes: the case that needs the most answers.
          const all = args.z ** 2 / 4 / (m / 100) ** 2
          // Rounded first, so that noise in the last digits doesn't add a person.
          const answers = Math.ceil(+(n < Infinity ? all / (1 + (all - 1) / n) : all).toPrecision(9))
          return { id: String(m), title: `${answers.toLocaleString()} answer${answers > 1 ? 's' : ''}`, subtitle: `The result is right within ${m} point${m === 1 ? '' : 's'}`, hint: `±${m}%`, copy: String(answers) }
        })
        return { title: about(args.z, n), list }
      },
    },
    {
      title: 'Survey Margin of Error',
      keywords: ['poll', 'confidence', 'accuracy', 'sample', 'respondents'],
      quiet: true,
      args: [{ name: 'answers', placeholder: 'Answers you have', type: 'number' }, people, confidence],
      run({ args }) {
        const n = total(args.people)
        const answers = +args.answers
        if (!(answers >= 1 && answers <= n)) throw new Error('Enter how many answers you have: at least 1, and no more than all people')
        const margin = +(args.z * Math.sqrt((0.25 / answers) * (n < Infinity ? (n - answers) / (n - 1 || 1) : 1)) * 100).toFixed(2)
        return { title: about(args.z, n), list: [{ title: `±${margin}%`, subtitle: `With ${answers.toLocaleString()} answer${answers === 1 ? '' : 's'} from people picked at random`, copy: `±${margin}%` }] }
      },
    },
  ],
}

export const demo = 'sample size'
export const tests = [
  { item: 0, rows: 5, first: '385 answers', shows: ['±5%', '95% confidence, any number of people', '1,068 answers', '9,604 answers', '2,401 answers', '97 answers', 'within 1 point\n'], then: { pick: 0, copies: '385' } },
  { item: 0, args: { margin: 5, people: 1000 }, first: '278 answers', shows: '1,000 people' },
  { item: 0, args: { margin: 4, z: '2.575829' }, first: '1,037 answers', rows: 6 },
  { item: 0, args: { people: 1 }, first: '1 answer' },
  { item: 0, args: { margin: 60 }, fails: 'between 0 and 50' },
  { item: 0, args: { people: 0 }, fails: '1 or more' },
  { item: 1, args: { answers: 1000 }, first: '±3.1%', then: { pick: 0, copies: '±3.1%' } },
  { item: 1, args: { answers: 278, people: 1000 }, first: '±5%' },
  { item: 1, args: { answers: 50, people: 50 }, first: '±0%' },
  { item: 1, args: { answers: 60, people: 50 }, fails: 'no more than all people' },
]
