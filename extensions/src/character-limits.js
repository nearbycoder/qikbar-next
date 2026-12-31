// Punctuation after a link is not part of it.
const LINK = /https?:\/\/\S*[^\s.,;:!?'")\]…”’]/g
// Characters that fit in the 7-bit alphabet of text messages. Those in the second list take two places.
const GSM = /^[\n\r @£$¥èéùìòÇØøÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ!"#¤%&'()*+,\-./0-9:;<=>?¡A-ZÄÖÑÜ§¿a-zäöñüà^{}\\[~\]|€]*$/
const DOUBLE = /[\^{}\\[~\]|€]/g

const letters = (text) => [...new Intl.Segmenter().segment(text)].map((s) => s.segment)
const plain = (text) => letters(text).length
/** X and Mastodon count every link as 23 characters. */
const linked = (text) => plain(text.replace(LINK, 'x'.repeat(23)))
/** X also counts emoji and most Asian characters twice. */
const weighted = (text) => letters(text.normalize('NFC').replace(LINK, 'x'.repeat(23))).reduce((n, c) => n + (/^[\0-\u10ff\u2000-\u200d\u2010-\u201f\u2032-\u2037]+$/.test(c) ? c.length : 2), 0)
/** Google Ads counts Chinese, Japanese and Korean characters twice. */
const wide = (text) => letters(text).reduce((n, c) => n + (/[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\uff00-\uff60]/.test(c) ? 2 : 1), 0)

const LIMITS = [
  ['X post', 280, weighted],
  ['Bluesky post', 300],
  ['Threads post', 500],
  ['Mastodon post', 500, linked],
  ['Instagram caption', 2200],
  ['LinkedIn post', 3000],
  ['YouTube title', 100],
  ['Search result title', 60],
  ['Meta description', 160],
  ['Google Ads headline', 30, wide],
  ['Google Ads description', 90, wide],
  ['App Store name', 30],
  ['Git commit subject', 50],
]

function cut(text, max, count) {
  const all = letters(text)
  const first = (n) => all.slice(0, n).join('').trim() + '…'
  let fits = 0
  for (let end = all.length; fits < end; ) {
    const middle = Math.ceil((fits + end) / 2)
    if (count(first(middle)) > max) end = middle - 1
    else fits = middle
  }
  return first(fits)
}

function sms(text) {
  const simple = GSM.test(text)
  const size = text.length + (simple ? (text.match(DOUBLE)?.length ?? 0) : 0)
  const [one, more] = simple ? [160, 153] : [70, 67]
  const parts = size > one ? Math.ceil(size / more) : 1
  return { title: 'Text message (SMS)', subtitle: `${parts} message${parts > 1 ? 's' : ''}${simple ? '' : ', shorter because of special characters'}`, icon: 'phone', hint: `${size} / ${parts > 1 ? parts * more : one}`, copy: text }
}

export default {
  id: 'character-limits',
  title: 'Character Limits',
  about: 'See whether a text fits posts, ads, search results and text messages.',
  icon: 'ruler',
  tags: ['Text'],
  items: [
    {
      title: 'Check Character Limits',
      keywords: ['count', 'length', 'tweet', 'twitter', 'x', 'sms', 'seo', 'title', 'meta description', 'too long'],
      run: ({ selection }) => ({
        title: 'Character Limits',
        placeholder: 'Type or paste text',
        empty: 'Type a text to see where it fits. ↵ copies it, cut to the limit if needed.',
        query: selection.replace(/\s+/g, ' '),
        wait: 0,
        list(query) {
          const text = query.trim()
          if (!text) return []
          return [
            ...LIMITS.map(([title, max, count = plain]) => {
              const size = count(text)
              const left = max - size
              return {
                title,
                subtitle: left < 0 ? `${-left} too many` : `${left} left`,
                icon: left < 0 ? 'alert' : 'check',
                hint: `${size} / ${max}`,
                ...(left < 0 ? { run: () => ({ copy: cut(text, max, count), toast: `Copied, cut to ${max} characters` }) } : { copy: text }),
              }
            }),
            sms(text),
          ]
        },
      }),
    },
  ],
}

export const demo = 'character limits'
export const tests = /* @__PURE__ */ (() => [
  { item: 0, rows: 0, shows: 'Type a text' },
  { item: 0, type: ' Hello world ', rows: 14, shows: ['269 left', '11 / 280', '49 left', '1 message', '11 / 160'], then: { pick: 'X post', copies: 'Hello world' } },
  { item: 0, type: 'a'.repeat(31), shows: '1 too many', then: { pick: 'App Store', copies: 'a'.repeat(29) + '…', shows: 'cut to 30 characters' } },
  { name: 'links and emoji', item: 0, type: 'See https://site.example/a/very/long/path/that/goes/on 👨‍👩‍👧', shows: ['30 / 280', '29 / 500', '56 / 300'] },
  { name: 'accents and links as X counts them', item: 0, type: '(https://a.example/) cafe\u0301', first: 'X post', shows: '30 / 280' },
  { name: 'wide characters', item: 0, type: '日本語', shows: ['6 / 30', '6 / 90', '3 / 60'] },
  { name: 'long message', item: 0, type: 'x'.repeat(161), shows: ['2 messages', '161 / 306'] },
  { name: 'euro sign takes two', item: 0, type: '5 €', shows: '4 / 160' },
  { name: 'special characters', item: 0, type: 'п'.repeat(71), shows: ['2 messages, shorter because', '71 / 134'] },
  { selection: 'two\n lines', item: 0, shows: '9 / 280' },
  { item: 0, type: 'Dark mode is here. Turn it on in Settings and tell us what you think.', rows: 14, first: 'X post', shows: '69 / 280', preview: true },
])()
