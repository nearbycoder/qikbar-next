const n = (v) => String(Math.round(v * 2) / 2)

export default {
  id: 'one-rep-max',
  title: 'One-Rep Max',
  about: 'Estimate your one-rep max from a lighter set, with weights for 2 to 12 reps.',
  icon: '🏋️',
  tags: ['Health'],
  items: [
    {
      title: 'One-Rep Max',
      keywords: ['1rm', 'strength', 'lifting', 'bench press', 'squat', 'deadlift', 'epley', 'brzycki', 'gym', 'weights'],
      args: [
        { name: 'weight', placeholder: 'Weight lifted', type: 'number' },
        { name: 'reps', placeholder: 'Reps (1 to 12)', type: 'number' },
      ],
      run({ args }) {
        const w = +args.weight
        const reps = +args.reps
        if (!(w > 0 && w < 1500)) throw new Error('Enter the weight you lifted')
        if (!(Number.isInteger(reps) && reps >= 1 && reps <= 12)) throw new Error('Enter 1 to 12 reps. Longer sets say little about your maximum.')
        // Brzycki's formula, turned around for the other rows.
        const share = (r) => (37 - r) / 36
        const max = w / share(reps)
        const epley = reps > 1 ? w * (1 + reps / 30) : w
        const row = (hint, v, subtitle) => ({ id: hint, title: n(v), subtitle, hint, icon: '🏋️', copy: n(v) })
        return {
          title: `${w} × ${reps}`,
          list: [
            row('One-rep max', max, `Brzycki. Epley says ${n(epley)}. Test it only with a spotter`),
            ...[2, 3, 5, 6, 8, 10, 12].map((r) => row(`${r} reps`, max * share(r), `${Math.round(100 * share(r))}% of the maximum`)),
          ],
        }
      },
    },
  ],
}

export const demo = 'one-rep max'
export const tests = [
  { item: 0, args: { weight: 100, reps: 5 }, rows: 8, first: '112.5', shows: ['Epley says 116.5', '109.5', '100', '89% of the maximum', '84.5', '75% of the maximum'], then: { pick: 0, copies: '112.5' } },
  { item: 0, args: { weight: 142.5, reps: 1 }, first: '142.5', shows: 'Epley says 142.5' },
  { item: 0, args: { weight: 100, reps: 20 }, fails: '1 to 12 reps' },
  { item: 0, args: { weight: 0, reps: 5 }, fails: 'weight you lifted' },
]
