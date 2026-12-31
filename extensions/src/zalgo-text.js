const ABOVE = [0x300, 0x315]
const THROUGH = [0x334, 0x338]
const BELOW = [0x316, 0x333]

const some = ([from, to], max) => Array.from({ length: Math.random() * (max + 1) }, () => String.fromCharCode(from + Math.random() * (to - from + 1))).join('')
const curse = (text, n) => text.replace(/[\p{L}\p{N}]/gu, (c) => c + some(ABOVE, n) + some(THROUGH, n / 4) + some(BELOW, n))

export default {
  id: 'zalgo-text',
  title: 'Zalgo Text',
  about: 'Make text look haunted with stacked marks, and clean it up again.',
  icon: '👻',
  tags: ['Fun'],
  items: [
    {
      title: 'Zalgo Text',
      keywords: ['glitch', 'creepy', 'cursed', 'haunted', 'corrupted', 'scary', 'halloween'],
      run: ({ selection }) => ({
        title: 'Zalgo Text',
        placeholder: 'Type some text',
        empty: 'Type some text. Every key gives new marks.',
        query: selection.replace(/\s+/g, ' ').trim(),
        wait: 0,
        list(query) {
          // No language stacks three marks on a letter, so that is Zalgo text. Accents go with it.
          const haunted = /[\u0300-\u036f]{3}/.test(query.normalize('NFD'))
          const text = haunted ? query.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim() : query.trim()
          if (!text) return []
          const row = (hint, copy) => ({ id: hint, title: copy.slice(0, 280), hint, copy })
          return [row('A little', curse(text, 2)), row('More', curse(text, 6)), row('Too much', curse(text, 15)), ...(haunted ? [row('Cleaned', text)] : [])]
        },
      }),
    },
  ],
}

export const demo = 'zalgo'
const bare = (t) => t.replace(/[\u0300-\u036f]/g, '')
const marks = (r) => r.copy.length
export const tests = /* @__PURE__ */ (() => [
  { item: 0, rows: 0, shows: 'Type some text' },
  { item: 0, type: ' He comes ', rows: 3, check: ({ rows }) => rows.every((r) => bare(r.copy) === 'He comes') && marks(rows[0]) > 8 && marks(rows[1]) > marks(rows[0]) && marks(rows[2]) > marks(rows[1]), then: { pick: 2, copies: (t) => bare(t) === 'He comes' } },
  { name: 'cleans up', item: 0, type: 'c\u0334\u0301\u0316a\u0316\u0334f', rows: 4, then: { pick: 'caf', copies: 'caf' } },
  { name: 'keeps accents', item: 0, type: 'Việt', rows: 3, check: ({ rows }) => rows[0].copy.normalize('NFC').includes('ệ') || rows[0].copy.includes('ệ') },
  { item: 0, type: '!?', first: '!?' },
  { item: 0, type: 'Happy Halloween', rows: 3, preview: true },
])()
