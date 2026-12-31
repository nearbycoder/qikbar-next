const DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

/** A Base32 secret, or the otpauth:// link inside a QR code. */
function read(text) {
  let secret = text.trim()
  let options = {}
  if (/^otpauth:/i.test(secret)) {
    if (!/^otpauth:\/\/totp\//i.test(secret)) throw new Error('Only time-based codes (otpauth://totp/…) work here')
    options = Object.fromEntries(new URLSearchParams(secret.split('?')[1]))
    secret = options.secret ?? ''
  }
  const code = secret.toUpperCase().replace(/[\s=-]/g, '')
  if (code.length < 8 || [...code].some((c) => !DIGITS.includes(c))) throw new Error('A secret has at least 8 letters A to Z and digits 2 to 7')
  const bits = [...code].map((c) => DIGITS.indexOf(c).toString(2).padStart(5, '0')).join('')
  const hash = (options.algorithm ?? 'SHA1').toUpperCase().replace(/^SHA-?/, 'SHA-')
  const digits = Number(options.digits || 6)
  const period = Number(options.period || 30)
  if (!/^SHA-(1|256|512)$/.test(hash) || ![6, 7, 8].includes(digits) || !(period >= 1 && period % 1 === 0)) throw new Error('This link asks for an algorithm, length or period that is not in use')
  return { key: Uint8Array.from(bits.match(/.{8}/g), (b) => parseInt(b, 2)), hash, digits, period }
}

/** RFC 6238: sign the number of periods since 1970 and cut digits out of the result. */
async function code({ key, hash, digits, period }, now) {
  const time = new DataView(new ArrayBuffer(8))
  time.setBigUint64(0, BigInt(Math.floor(now / 1000 / period)))
  const secret = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash }, false, ['sign'])
  const sign = new DataView(await crypto.subtle.sign('HMAC', secret, time))
  const at = sign.getUint8(sign.byteLength - 1) & 15
  return `${(sign.getUint32(at) & 0x7fffffff) % 10 ** digits}`.padStart(digits, '0')
}

export default {
  id: 'totp-code',
  title: 'Two-Factor Code',
  about: 'Make the 6-digit code for a 2FA secret, to test a login. The secret is not saved.',
  icon: 'shield',
  tags: ['Developer'],
  items: [
    {
      title: 'Get Two-Factor Code',
      keywords: ['totp', '2fa', 'mfa', 'otp', 'authenticator', 'one-time password'],
      args: [{ name: 'secret', placeholder: 'Secret or otpauth:// link', type: 'password' }],
      run({ args }) {
        if (!crypto.subtle) throw new Error('This only works on https pages')
        const setup = read(args.secret)
        return {
          title: 'Two-Factor Code',
          empty: 'No code',
          async *list(_, { signal }) {
            while (!signal.aborted) {
              const now = Date.now()
              const row = async (id, at) => {
                const copy = await code(setup, at)
                return { id, title: copy.replace(/^(...)(...)$/, '$1 $2'), icon: 'shield', copy }
              }
              const left = setup.period - (Math.floor(now / 1000) % setup.period)
              yield [
                { ...(await row('now', now)), subtitle: 'Now', hint: `${left} s left` },
                { ...(await row('next', now + setup.period * 1000)), subtitle: 'Next' },
              ]
              await new Promise((done) => setTimeout(done, 1000 - (now % 1000)))
            }
          },
        }
      },
    },
  ],
}

export const demo = 'two-factor code'

// RFC 6238, appendix B: 94287082 at 59 s and 07081804 at 1111111109 s, for SHA-1.
const secret = 'gezd gnbv gy3t qojq GEZDGNBVGY3TQOJQ'
export const tests = [
  { now: '1970-01-01T00:00:59Z', item: 0, args: { secret }, rows: 2, first: '287 082', shows: '1 s left', then: { pick: 0, copies: '287082' } },
  { now: '2005-03-18T01:58:29Z', item: 0, args: { secret: `otpauth://totp/ACME:ann?secret=${secret.replaceAll(' ', '')}&digits=8&issuer=ACME` }, first: '07081804', then: { wait: 1000, first: '14050471', shows: '30 s left' } },
  { item: 0, args: { secret: 'hello 1' }, fails: 'A secret has at least 8' },
  // RFC 6238, appendix B, for SHA-256 with its own 32 byte key.
  { now: '1970-01-01T00:00:59Z', item: 0, args: { secret: 'otpauth://totp/x?algorithm=SHA256&digits=8&secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZA' }, first: '46119246' },
  { item: 0, args: { secret: 'otpauth://totp/x?secret=GEZDGNBV&digits=20' }, fails: 'not in use' },
  { item: 0, args: { secret: 'otpauth://totp/x?secret=GEZDGNBV&algorithm=MD5' }, fails: 'not in use' },
  { item: 0, args: { secret: 'otpauth://hotp/x?secret=GEZDGNBV' }, fails: 'Only time-based' },
  { now: '2026-01-15T12:00:12Z', item: 0, args: { secret: 'JBSW Y3DP EHPK 3PXP' }, rows: 2, shows: '18 s left', then: { pick: 0, copies: /^\d{6}$/, preview: true } },
]
