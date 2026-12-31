const G = 9.80665
const n = (v) => v.toLocaleString(undefined, { maximumSignificantDigits: 4 })

export default {
  id: 'projectile',
  title: 'Projectile Motion',
  about: 'Range, peak and flight time of a throw or launch, ignoring air.',
  icon: 'target',
  tags: ['Science'],
  items: [
    {
      title: 'Projectile Motion',
      keywords: ['range', 'trajectory', 'launch', 'throw', 'angle', 'ballistics', 'physics', 'parabola'],
      args: [
        { name: 'speed', placeholder: 'Speed, m/s', type: 'number' },
        { name: 'angle', placeholder: 'Angle (45°)', type: 'number', optional: true },
        { name: 'height', placeholder: 'Height, m (0)', type: 'number', optional: true },
      ],
      run({ args }) {
        const v = +args.speed
        const angle = +(args.angle || 45)
        const h = +(args.height || 0)
        if (!(v > 0 && v < 11000)) throw new Error('Enter a speed above 0 and below 11,000 m/s')
        if (!(Math.abs(angle) <= 90)) throw new Error('Enter an angle from -90 to 90 degrees')
        if (!(h >= 0) || (!h && angle <= 0)) throw new Error('Launch upward, or from a height above zero')
        const up = v * Math.sin((angle * Math.PI) / 180)
        // Straight up goes nowhere; the cosine of 90° is not quite zero in binary.
        const along = Math.abs(angle) === 90 ? 0 : v * Math.cos((angle * Math.PI) / 180)
        const down = Math.sqrt(up * up + 2 * G * h)
        const time = (up + down) / G
        const row = (hint, title) => ({ id: hint, title, hint, icon: 'target', copy: title })
        return {
          title: `${v} m/s at ${angle}°${h ? ` from ${h} m` : ''}`,
          list: [
            row('Range', `${n(along * time)} m`),
            row('Highest point', `${n(h + Math.max(0, up) ** 2 / (2 * G))} m`),
            row('Time in the air', `${n(time)} s`),
            row('Speed on landing', `${n(Math.hypot(along, down))} m/s`),
            row('Angle on landing', `${n((Math.atan2(down, along) * 180) / Math.PI)}° below horizontal`),
          ],
        }
      },
    },
  ],
}

export const demo = 'projectile motion'
export const tests = [
  { item: 0, args: { speed: 20 }, first: '40.79 m', shows: ['20 m/s at 45°', '10.2 m', '2.884 s', '20 m/s', '45° below'], then: { pick: 0, copies: '40.79 m' } },
  { item: 0, args: { speed: 10, angle: 0, height: 20 }, first: '20.2 m', shows: ['20 m', '2.02 s', '22.19 m/s', '63.21° below', 'from 20 m'] },
  { item: 0, args: { speed: 10, angle: 90 }, first: '0 m', shows: ['5.099 m', '2.039 s'] },
  { item: 0, args: { speed: 0 }, fails: 'above 0' },
  { item: 0, args: { speed: 10, angle: -10 }, fails: 'Launch upward' },
  { item: 0, args: { speed: 10, angle: 120 }, fails: 'from -90 to 90' },
]
