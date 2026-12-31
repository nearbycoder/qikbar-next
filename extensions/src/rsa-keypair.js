const pem = (name, data) => {
  const code = btoa(Array.from(new Uint8Array(data), (b) => String.fromCharCode(b)).join(''))
  return `-----BEGIN ${name}-----\n${code.match(/.{1,64}/g).join('\n')}\n-----END ${name}-----\n`
}

function save(name, text) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text]))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 9999)
  return { toast: `${name} saved` }
}

export default {
  id: 'rsa-keypair',
  title: 'RSA Key Pair',
  about: 'Make an RSA public and private key as PEM or JWK, in this browser only.',
  icon: 'key',
  tags: ['Developer'],
  items: [
    {
      title: 'Generate RSA Key Pair',
      keywords: ['pem', 'public key', 'private key', 'rs256', 'jwk', 'pkcs8', 'openssl', 'crypto'],
      args: [{ name: 'size', options: ['3072 bits', '4096 bits', '2048 bits'] }],
      async run({ args }) {
        if (!crypto.subtle) throw new Error('This only works on https pages')
        const keys = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: parseInt(args.size), publicExponent: Uint8Array.of(1, 0, 1), hash: 'SHA-256' }, true, ['sign', 'verify'])
        const read = (format, key) => crypto.subtle.exportKey(format, key)
        const jwk = async (key) => {
          // Without these two, the key also works for other RSA uses.
          const { alg, key_ops, ext, ...rest } = await read('jwk', key)
          return JSON.stringify(rest, null, 2)
        }
        const { publicKey, privateKey } = keys
        const row = (title, subtitle, copy, file, icon) => ({ title, subtitle, icon, copy, detail: `~~~~\n${copy}\n~~~~`, actions: [{ title: `Download ${file}`, icon: 'download', run: () => save(file, copy) }] })
        return {
          title: `RSA, ${args.size}`,
          split: true,
          list: [
            row('Private Key', 'PEM, PKCS #8. Keep it secret.', pem('PRIVATE KEY', await read('pkcs8', privateKey)), 'private.pem', 'lock'),
            row('Public Key', 'PEM, SPKI', pem('PUBLIC KEY', await read('spki', publicKey)), 'public.pem', 'unlock'),
            row('Private Key as JWK', 'JSON. Keep it secret.', await jwk(privateKey), 'private.jwk.json', 'braces'),
            row('Public Key as JWK', 'JSON', await jwk(publicKey), 'public.jwk.json', 'braces'),
          ],
        }
      },
    },
  ],
}

export const demo = 'rsa key'
export const tests = [
  {
    item: 0,
    args: { size: '2048 bits' },
    rows: 4,
    shows: 'RSA, 2048 bits',
    then: [
      { action: 'Download private.pem', downloads: { name: 'private.pem', text: /^-----BEGIN PRIVATE KEY-----\nMII[^-]+\n-----END PRIVATE KEY-----\n$/ } },
    ],
  },
  { item: 0, args: { size: '2048 bits' }, then: { pick: 'Public Key', copies: /^-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA[^-]+IDAQAB\n-----END PUBLIC KEY-----\n$/ } },
  { item: 0, args: { size: '2048 bits' }, then: { pick: 'Public Key as JWK', copies: (t) => ((k) => k.kty === 'RSA' && k.e === 'AQAB' && !k.d && !k.alg && atob(k.n.replaceAll('-', '+').replaceAll('_', '/')).length === 256)(JSON.parse(t)) } },
]
