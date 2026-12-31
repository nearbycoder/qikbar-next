const encode = (text) => btoa(Array.from(new TextEncoder().encode(text), (b) => String.fromCharCode(b)).join(''))

/** Text, or the bytes in hex when they are no text. Nothing when it isn't Base64. */
function decode(text) {
  const code = text.replace(/^data:[^,]*;base64,|\s+|=+\s*$/g, '').replaceAll('-', '+').replaceAll('_', '/')
  if (code.length < (text.includes('=') ? 2 : 4) || code.length % 4 === 1 || /[^a-z\d+/]/i.test(code)) return
  const bytes = Uint8Array.from(atob(code), (c) => c.charCodeAt())
  try {
    const plain = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
    if (!/[\0-\x08\x0e-\x1f]/.test(plain)) return { hint: 'Decoded', copy: plain }
  } catch {}
  return { hint: `${bytes.length} bytes, not text`, copy: Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(' ') }
}

function rows(text) {
  const code = encode(text)
  const plain = decode(text)
  const url = code.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
  const list = [{ hint: 'Encoded', copy: code }]
  if (url !== code) list.push({ hint: 'Encoded for URLs', copy: url })
  // Short words are valid Base64 too, so what is probably text comes second.
  if (plain) list[/^Dec/.test(plain.hint) ? 'unshift' : 'push'](plain)
  return list.map((r) => ({ id: r.hint, title: r.copy.slice(0, 250).trim() || '(spaces)', icon: 'code', ...r }))
}

export default {
  id: 'base64',
  title: 'Base64',
  about: 'Encode text as Base64 or decode it, with full Unicode and the URL-safe form.',
  icon: 'code',
  tags: ['Developer'],
  items: [
    {
      title: 'Encode or Decode Base64',
      keywords: ['atob', 'btoa', 'base64url', 'convert'],
      run: ({ selection }) => ({
        title: 'Base64',
        placeholder: 'Text or Base64',
        empty: 'Type or paste text to encode or decode. Select text first to keep its line breaks.',
        wait: 0,
        list: (query) => ((query ||= selection) ? rows(query) : []),
      }),
    },
  ],
}

export const demo = 'base64'
export const tests = [
  { item: 0, rows: 0, shows: 'Type or paste' },
  { item: 0, type: 'Hello, world!', first: 'SGVsbG8sIHdvcmxkIQ==', rows: 2, shows: 'SGVsbG8sIHdvcmxkIQ', then: { pick: 0, copies: 'SGVsbG8sIHdvcmxkIQ==' } },
  { item: 0, type: 'SGVsbG8sIHdvcmxkIQ==', first: 'Hello, world!', then: { pick: 0, copies: 'Hello, world!' } },
  { item: 0, type: '4pyTIMOgIGxhIG1vZGU', first: '✓ à la mode' },
  { item: 0, type: '✓ à la mode', first: '4pyTIMOgIGxhIG1vZGU=' },
  { item: 0, type: '/+8=', shows: ['2 bytes, not text', 'ff ef'] },
  { item: 0, type: 'eyJhIjoiPz8_In0', first: '{"a":"???"}' },
  { selection: 'a\nb', item: 0, pick: 0, copies: 'YQpi' },
]
