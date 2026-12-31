const UP = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890.,!?\'"&_()[]{}<>'
const DOWN = [...'ɐqɔpǝɟƃɥᴉɾʞʅɯuodbɹsʇnʌʍxʎz∀ᗺƆᗡƎℲ⅁HIſʞ⅂WNOԀὉᴚS⊥∩ΛMX⅄ZƖᄅƐㄣϛ9ㄥ860˙\'¡¿,„⅋‾)(][}{><']

const turn = (text) => [...new Intl.Segmenter().segment(text)].map(({ segment }) => {
  const [c, ...marks] = segment.normalize('NFD')
  const at = UP.indexOf(c)
  // Upside-down text can be turned back.
  if (at < 0 && DOWN.includes(segment)) return UP[DOWN.indexOf(segment)]
  return (at < 0 ? (UP[DOWN.indexOf(c)] ?? c) : DOWN[at]) + marks.join('')
}).reverse().join('')

export default {
  id: 'upside-down-text',
  title: 'Upside Down Text',
  about: 'Flip text on its head with look-alike letters.',
  icon: 'refresh',
  tags: ['Text'],
  items: [
    {
      title: 'Turn Text Upside Down',
      keywords: ['flip', 'rotate', 'inverted', 'unicode', 'fun'],
      run: ({ selection }) => ({
        title: 'Upside Down',
        placeholder: 'Type some text',
        empty: 'Type some text to turn it upside down',
        query: selection.replace(/\s+/g, ' ').trim(),
        wait: 0,
        list(query) {
          const copy = turn(query.trim())
          return copy ? [{ id: 'text', title: copy.slice(0, 200), icon: 'refresh', copy }] : []
        },
      }),
    },
  ],
}

export const demo = 'upside down'
export const tests = [
  { item: 0, rows: 0, shows: 'Type some text' },
  { item: 0, type: ' Hello, you! ', rows: 1, first: "¡noʎ 'oʅʅǝH", then: { pick: 0, copies: "¡noʎ 'oʅʅǝH" } },
  { name: 'every letter has a partner', item: 0, type: 'abcdefghijklmnopqrstuvwxyz', first: 'zʎxʍʌnʇsɹbdouɯʅʞɾᴉɥƃɟǝpɔqɐ' },
  { name: 'digits and brackets', item: 0, type: '(1234567890)', first: '(068ㄥ9ϛㄣƐᄅƖ)' },
  { name: 'back again', item: 0, type: 'Ὁ ʞɔɐq', first: 'back Q' },
  { name: 'emoji', item: 0, type: 'hi 👨‍👩‍👧', first: '👨‍👩‍👧 ᴉɥ' },
]
