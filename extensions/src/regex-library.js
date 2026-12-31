/** Name, words to find it by, pattern, text that fits and text that doesn't. */
const LIST = [
  ['Email address', 'mail', /^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'ann@example.com', 'ann@example', 'Loose on purpose: only a mail proves that an address works.'],
  ['Web link', 'url http', /^https?:\/\/[^\s/?#]+[^\s]*$/i, 'https://example.com/a?b=1', 'example.com'],
  ['Domain name', 'host dns', /^(?=.{1,253}$)([a-z\d]([a-z\d-]{0,61}[a-z\d])?\.)+[a-z][a-z\d-]{0,61}[a-z\d]$/i, 'shop.example.com', '-a.com'],
  ['IPv4 address', 'ip network', /^((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(?!$)|$)){4}$/, '192.168.0.1', '256.1.1.1'],
  ['MAC address', 'network', /^([\da-f]{2}[:-]){5}[\da-f]{2}$/i, '00:1B:44:11:3a:b7', '00:1B:44:11:3a'],
  ['UUID', 'guid id', /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i, '0190163d-8694-739b-aea5-966c26f8ad91', '0190163d-8694'],
  ['Hex color', 'css colour', /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i, '#22d3ee', '#12345'],
  ['Date, YYYY-MM-DD', 'iso 8601', /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, '2026-02-28', '2026-13-01', 'Accepts February 30.'],
  ['Time, 24 hours', 'clock hh:mm', /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, '23:59', '24:00'],
  ['Whole number', 'integer digits', /^-?\d+$/, '-42', '4.2'],
  ['Decimal number', 'float', /^-?(\d+(\.\d+)?|\.\d+)$/, '-3.14', '3.'],
  ['Number with thousands', 'comma amount money', /^-?\d{1,3}(,\d{3})*(\.\d+)?$/, '1,234,567.89', '12,34'],
  ['International phone number', 'e.164 tel', /^\+[1-9]\d{6,14}$/, '+4791234567', '091234567'],
  ['US ZIP code', 'postal', /^\d{5}(-\d{4})?$/, '94103-1234', '9410'],
  ['Slug', 'url path kebab', /^[a-z\d]+(-[a-z\d]+)*$/, 'hello-world-2', 'Hello--world'],
  ['User name', 'login handle', /^[a-z][\w-]{2,19}$/i, 'ann_b', '1ann', '3 to 20 characters, starting with a letter.'],
  ['Version number', 'semver', /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[\da-z.-]+)?(\+[\da-z.-]+)?$/i, '1.2.3-beta.1', '1.02.3', 'A little looser than semver.org after the hyphen.'],
  ['Repeated word', 'duplicate double', /\b(\w+)\s+\1\b/i, 'the the end', 'the then'],
  ['Empty line', 'blank', /^\s*$/m, 'a\n\nb', 'a\nb'],
  ['Spaces at the end of a line', 'trailing whitespace trim', /[ \t]+$/m, 'a \nb', 'a b'],
  ['Text in quotes', 'string', /"(\\.|[^"\\])*"/, 'say "a \\" b"', 'say "a'],
  ['HTML tag', 'xml element', /<\/?[a-z][^\s>/]*("[^"]*"|'[^']*'|[^"'>])*>/i, '<a title=">">', '1 < 2'],
]

export default {
  id: 'regex-library',
  title: 'Regex Library',
  about: 'Copy tested patterns for email, links, dates, numbers and other common text.',
  icon: 'book',
  tags: ['Developer'],
  items: [
    {
      title: 'Find a Regex Pattern',
      keywords: ['regular expression', 'regexp', 'email', 'url', 'phone', 'date', 'validate', 'library'],
      run: () => ({
        title: 'Regex Library',
        placeholder: 'What should it match?',
        split: true,
        list: LIST.map(([title, words, re, yes, no, note]) => ({
          title,
          keywords: words.split(' '),
          icon: 'search',
          detail: `~~~~regex\n${re}\n~~~~\n\nMatches\n\n~~~~\n${yes}\n~~~~\n\nNot\n\n~~~~\n${no}\n~~~~\n\n${note ?? ''}`,
          copy: `${re}`,
          actions: [{ title: 'Copy Without Slashes', icon: 'copy', run: () => ({ copy: re.source }) }],
        })),
      }),
    },
  ],
}

export const demo = 'regex library'
export const tests = [
  {
    item: 0,
    rows: 22,
    // Every pattern is tried on its own examples.
    check: ({ rows }) => {
      for (const r of rows) {
        const [code, yes, no] = [...r.detail.matchAll(/~~~~(?:regex)?\n([^]*?)\n~~~~/g)].map((m) => m[1])
        const [, source, flags] = code.match(/^\/([^]*)\/(\w*)$/)
        const re = new RegExp(source, flags)
        if (!re.test(yes) || re.test(no)) return `${r.title} is wrong`
      }
    },
  },
  { item: 0, type: 'zip', rows: 1, then: { pick: 0, copies: '/^\\d{5}(-\\d{4})?$/' } },
  { item: 0, type: 'whole', action: 'Without Slashes', copies: '^-?\\d+$' },
]
