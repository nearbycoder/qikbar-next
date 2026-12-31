const RATIOS = { 'Major third': 1.25, 'Minor second': 1.067, 'Major second': 1.125, 'Minor third': 1.2, 'Perfect fourth': 1.333, 'Augmented fourth': 1.414, 'Perfect fifth': 1.5, 'Golden ratio': 1.618 }
const STEPS = ['xs', 'sm', 'base', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl']

export default {
  id: 'type-scale',
  title: 'Type Scale',
  about: 'Get matching font sizes from one base size and a ratio.',
  icon: 'text',
  tags: ['Design'],
  items: [
    {
      title: 'Create Type Scale',
      keywords: ['modular', 'typography', 'font sizes', 'ratio', 'headings', 'golden', 'rem'],
      args: [
        { name: 'ratio', options: Object.entries(RATIOS).map(([name, value]) => ({ title: `${name}, ${value}`, value: String(value) })) },
        { name: 'base', placeholder: 'Base in px (16)', type: 'number', optional: true },
      ],
      run({ args }) {
        const base = +(args.base || 16)
        if (!(base >= 1 && base <= 200)) throw new Error('Choose a base size from 1 to 200 px')
        const sizes = STEPS.map((name, i) => [name, base * args.ratio ** (i - 2)])
        const rem = (px) => +(px / 16).toFixed(3) + 'rem'
        const actions = [{ title: 'Copy All as CSS Variables', icon: 'code', run: () => ({ copy: `:root {\n${sizes.map(([name, px]) => `  --text-${name}: ${rem(px)};\n`).join('')}}` }) }]
        return {
          title: 'Type Scale',
          empty: 'No step by that name',
          list: [...sizes].reverse().map(([name, px]) => ({ title: rem(px), subtitle: +px.toFixed(2) + 'px', hint: name, keywords: [name], copy: rem(px), actions })),
        }
      },
    },
  ],
}

export const demo = 'create type scale'
export const tests = [
  // 16 × 1.25⁶ = 61.035
  { item: 0, rows: 9, first: '3.815rem', shows: ['61.04px', '1rem\n16px\nbase', '0.8rem', '0.64rem'], then: { pick: '1.25rem', copies: '1.25rem' } },
  { item: 0, args: { ratio: '1.5', base: 20 }, shows: ['30px', '1.875rem', '8.89px'] },
  { item: 0, action: 'All as CSS', copies: /^:root \{\n  --text-xs: 0\.64rem;\n  --text-sm: 0\.8rem;\n  --text-base: 1rem;\n(.+\n){5}  --text-5xl: 3\.815rem;\n\}$/ },
  { item: 0, args: { base: 0 }, fails: 'from 1 to 200' },
]
