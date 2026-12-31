const strict = (text) => encodeURIComponent(text).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt().toString(16).toUpperCase())

function rows(text) {
  // Half an emoji can't be encoded.
  text = text.toWellFormed()
  const out = []
  if (/%[\da-f]{2}/i.test(text)) {
    try {
      const plain = decodeURIComponent(text.replaceAll('+', ' '))
      out.push(['Decoded', plain])
      if (text.includes('+')) out.push(['Decoded, + kept', decodeURIComponent(text)])
    } catch {
      out.push(['Decoded as far as possible', text.replace(/(%[\da-f]{2})+/gi, (m) => new TextDecoder().decode(Uint8Array.from(m.slice(1).split('%'), (h) => parseInt(h, 16))))])
    }
  }
  out.push(['For a parameter or path part', strict(text)], ['For a form, space as +', `${new URLSearchParams({ x: text })}`.slice(2)])
  if (/^[a-z]+:\/\//i.test(text)) out.push(['Whole link, keeps : / ? &', encodeURI(text).replace(/%25(?=[\da-f]{2})/gi, '%')])
  return out.map(([hint, copy]) => ({ id: hint, title: copy.slice(0, 250), hint, icon: 'link', copy }))
}

export default {
  id: 'url-encode',
  title: 'URL Encoder',
  about: 'Percent-encode text for a link, or decode it, as you type.',
  icon: 'link',
  tags: ['Developer'],
  items: [
    {
      title: 'Encode or Decode URL',
      keywords: ['percent', 'uri', 'escape', 'unescape', 'encodeuricomponent', 'urlencode', 'urldecode'],
      run: ({ selection }) => ({
        title: 'URL Encode and Decode',
        placeholder: 'Text or %20 code',
        empty: 'Type or paste text to encode or decode',
        wait: 0,
        list: (query) => ((query ||= selection) ? rows(query) : []),
      }),
    },
  ],
  sources: [
    // Only text without spaces that has an encoded character.
    { title: 'URL Decoded', match: /^(?!https?:)[^\s%]*%[\da-f]{2}\S*$/i, search: (query) => rows(query).filter((r) => /^Decoded$/.test(r.hint) && r.copy !== query && /[a-z]/i.test(query)) },
  ],
}

export const demo = 'url encode'
export const tests = [
  { item: 0, rows: 0, shows: 'Type or paste' },
  { item: 0, type: "a b&c=é(1)!", rows: 2, first: 'a%20b%26c%3D%C3%A9%281%29%21', shows: 'a+b%26c%3D%C3%A9%281%29%21', then: { pick: 0, copies: 'a%20b%26c%3D%C3%A9%281%29%21' } },
  { item: 0, type: 'caf%C3%A9+au%20lait', first: 'café au lait', shows: 'café+au lait' },
  { item: 0, type: 'https://x.example/a b?q=1&r=%20', shows: 'https://x.example/a%20b?q=1&r=%20' },
  { item: 0, type: '100%25 %E9', shows: '100% �' },
  { item: 0, type: 'a\ud83d', first: 'a%EF%BF%BD' },
  { query: 'hello%20world', rows: 1, first: 'hello world', then: { pick: 0, copies: 'hello world' } },
  { query: '20%30', rows: 0 },
  { query: '15% of 80', rows: 0 },
  { item: 0, type: 'fish & chips, 50% off', rows: 2, first: 'fish%20%26%20chips%2C%2050%25%20off', preview: true },
]
