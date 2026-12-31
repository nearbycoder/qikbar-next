// The palettes of Tailwind CSS 4.3, each from 50 to 950, as bytes of red, green and blue.
const DATA =
  'red /vLy/+Li/8nJ/6Ki/2Rn+yw25wALwQAHnwcSghgaRggJ orange //ft/+3U/9an/7hq/4kE/2kA9UkAyjUAny0AfioMRBMG amber //vr/vPG/uaF/9Iw/7kA/poA4XEAu00AlzwAezMGRhkB yellow /vzo/vnC//CF/98g/ccA8LEA0IcApl8AiUsAcz4KQyAE lime 9/7n7PzK2PmZu/RRmuYAfM8AXqUASX0APGMANVMOGS4D green 8P303PznufjPe/GoBd9yAMlQAKY+AII2AWYwDVQrAy4V emerald 7P310PrlpPTPXum1ANSSALx9AJlmAHpVAGBFAE87ACwi teal 8P36y/vxlvfkRuzVANW+ALunAJaJAHhvAF9aC09KAi8u cyan 7P7/zvr+ovT9U+r9ANPyALjbAJK4AHWVAF94EE5kBTNF sky 8Pn/3/L+uOb+dNT/ALz/AKb0AITRAGmoAFmKAkpwBS9K blue 7/b/2+r+vtv/jsX/UaL/K3//FV38FEfmGTy4HDmOFiRW indigo 7vL/4Of/xtL/o7P/fIb/YV//Tzn2Qy3XNyqsMSyFHhpN violet 9fP/7en+3db/xLT/poT/jlH/fyL+cAjnXQ7ATReaLw1o purple +vX/8+j/6dT/2rL/wnr/rUb/mBD6ggDbbhGwWRaLPANm fuchsia /fT/+uj/9s//9Kj/7Wr/4Sr7yADeqAC3igGUchN4SwBP pink /fL4/Ofz/M7o/aXV+2S29jOa5gB2xgBcowBMhhBDUQQk rose //Hy/+Tm/8zT/6Gt/2N+/yBW7AA/xwA2pQA2iwg2TQIY slate +Pr88fX54ujwytXikKG5YnSORVVsMUFYHSk9DxcrAgYY gray +fr78/T25efr0dXcmaGvanKCSlVlNkFTHik5EBgoAwcS zinc +vr69PT15OTn1NTYn5+pcXF7UlJcPz9GJycqGBgbCQkL neutral +vr69fX15eXl1NTUoaGhc3NzUlJSQEBAJiYmFxcXCgoK stone +vr59fX05+Xk1tPRpqCbeXFrV1NNREA7KSUkHBkXDAoJ mauve +vr68/Hz5+Tn19DXqJ6peWl7WUxbRjlHKiEsHRYeDAkM olive +/v59PTw6Ojj2NjQq6ucfHxnW1tLR0c5KysiHR0WDAwJ mist +fv78fPz4+fo0NbYnKirZ3h8S1hbOURHIikrFhsdCQsM taupe +/r58/Hx6OTj2NLQq6CcfG1nW09LRzw5KyQiHRgWDAoJ'.split(' ')
const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]

const rows = () =>
  DATA.flatMap((name, n) =>
    n % 2
      ? []
      : STEPS.map((step, i) => {
          const hex = '#' + [...atob(DATA[n + 1]).slice(i * 3, i * 3 + 3)].map((c) => c.charCodeAt().toString(16).padStart(2, '0')).join('')
          const title = `${name}-${step}`
          return {
            title,
            hint: hex,
            keywords: [hex],
            icon: `<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="${hex}" stroke="#8888"/></svg>`,
            copy: hex,
            actions: [
              { title: 'Copy Name', icon: 'tag', run: () => ({ copy: title }) },
              { title: 'Copy CSS Variable', icon: 'code', run: () => ({ copy: `var(--color-${title})` }) },
            ],
          }
        }),
  )

export default {
  id: 'tailwind-colors',
  title: 'Tailwind Colors',
  about: 'Search the Tailwind CSS 4 palette and copy a color as hex, name or variable.',
  icon: 'palette',
  tags: ['Design'],
  items: [
    {
      title: 'Search Tailwind Colors',
      keywords: ['palette', 'css', 'hex', 'colour', 'slate', 'zinc', 'red', 'blue', 'sky', 'tw'],
      run: () => ({ title: 'Tailwind Colors', placeholder: 'Find a color: sky 500', empty: 'No Tailwind color by that name', list: rows() }),
    },
  ],
}

export const demo = 'search tailwind colors'
export const tests = [
  { item: 0, type: 'sky', preview: true, rows: 11, first: 'sky-50', shows: '#00a6f4' },
  { item: 0, rows: 286, first: 'red-50', shows: ['#fef2f2', '#030712'], then: { type: 'red 500', first: 'red-500', shows: '#fb2c36' } },
  { item: 0, type: 'sky-500', rows: 1, shows: '#00a6f4', then: { pick: 0, copies: '#00a6f4' } },
  { item: 0, type: 'gray-950', action: 'Copy Name', copies: 'gray-950' },
  { item: 0, type: 'gray-950', action: 'CSS Variable', copies: 'var(--color-gray-950)' },
  { item: 0, type: 'taupe', rows: 11, first: 'taupe-50' },
  { item: 0, type: '#6a7282', rows: 1, first: 'gray-500' },
  { item: 0, type: 'burgundy', rows: 0, shows: 'No Tailwind color' },
]
