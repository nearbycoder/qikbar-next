// The rules of dotenv: # starts a comment unless it is in quotes, and only double quotes know \n.
const LINE = /^[ \t]*(?:export[ \t]+)?([\w.-]+)(?:[ \t]*=|:(?=\s))[ \t]*(?:(?:'((?:\\'|[^'])*)'|"((?:\\"|[^"])*)"|`((?:\\`|[^`])*)`)(?=[ \t]*(?:#|\r?$))|([^#\r\n]*))/gm

const parse = (text) =>
  [...text.matchAll(LINE)].map(([, key, single, double, tick, plain]) => [key, double?.replace(/\\n/g, '\n').replace(/\\r/g, '\r') ?? single ?? tick ?? plain.trim()])

export default {
  id: 'env-to-json',
  title: '.env to JSON',
  about: 'Turn a .env file into JSON, or into an example file without the secrets.',
  icon: 'convert',
  tags: ['Data'],
  items: [
    {
      title: 'Convert .env to JSON',
      keywords: ['dotenv', 'environment', 'variables', 'secrets', 'example', 'parse'],
      run: ({ selection }) => ({
        title: '.env to JSON',
        button: 'Convert',
        form: [{ name: 'env', label: '.env file', type: 'textarea', value: selection, placeholder: 'PORT=3000\nNAME="My app"', help: 'It stays in this browser.' }],
        submit({ env }) {
          const pairs = parse(env)
          if (!pairs[0]) throw new Error('Paste lines such as PORT=3000')
          const json = JSON.stringify(Object.fromEntries(pairs), null, 2)
          return {
            title: `${pairs.length} variable${pairs.length > 1 ? 's' : ''}`,
            detail: `~~~~json\n${json}\n~~~~`,
            copy: json,
            actions: [
              { title: 'Copy .env.example', icon: 'eye-off', run: () => ({ copy: pairs.map(([k]) => k + '=').join('\n'), toast: 'Names copied, without values' }) },
              { title: 'Copy docker run Flags', icon: 'terminal', run: () => ({ copy: pairs.map(([k, v]) => `-e '${k}=${v.replaceAll("'", `'\\''`)}'`).join(' ') }) },
            ],
          }
        },
      }),
    },
  ],
}

export const demo = 'env to json'

const env = '# app\nexport PORT=3000 # web\nNAME="My \\n # app"\nRAW=\'a\\nb\'\nEMPTY=\nKEY="-----BEGIN\nabc"\nURL=postgres://a:b@c/d?x=1'
export const tests = [
  { item: 0, then: [{ submit: { env }, shows: '6 variables' }, { enter: true, copies: JSON.stringify({ PORT: '3000', NAME: 'My \n # app', RAW: 'a\\nb', EMPTY: '', KEY: '-----BEGIN\nabc', URL: 'postgres://a:b@c/d?x=1' }, null, 2) }] },
  { item: 0, submit: { env }, then: { action: 'Copy .env.example', copies: 'PORT=\nNAME=\nRAW=\nEMPTY=\nKEY=\nURL=' } },
  { item: 0, submit: { env: "A=1\nB=it's" }, then: { action: 'docker run', copies: "-e 'A=1' -e 'B=it'\\''s'" } },
  // Not only the first part.
  { item: 0, submit: { env: 'P="/bin":$PATH' }, then: { enter: true, copies: JSON.stringify({ P: '"/bin":$PATH' }, null, 2) } },
  { item: 0, submit: { env: '# nothing' }, fails: 'Paste lines such as' },
  {
    item: 0,
    submit: { env: 'NODE_ENV=production\nPORT=3000 # behind the proxy\nAPI_URL="https://api.shop.example"\nCACHE_TTL=600\nLOG_LEVEL=info' },
    then: { enter: true, copies: JSON.stringify({ NODE_ENV: 'production', PORT: '3000', API_URL: 'https://api.shop.example', CACHE_TTL: '600', LOG_LEVEL: 'info' }, null, 2), preview: true },
  },
]
