const COMMAND = /^\s*(?:sudo\s+)?(?:docker|podman)\s+(?:container\s+)?(?:run|create)\s+([^]+)/i
// Short and long option, then Compose's name if it differs by more than underscores.
// [] is a list, {} a map from name=value, ? has no value, - means nothing to Compose, ! has no match there.
const OPTIONS = {}
for (const spec of 'p/publish:ports[] v/volume:volumes[] mount:volumes[] e/env:environment[] env-file[] network:networks[] net:networks[] l/label:labels[] add-host:extra_hosts[] dns[] cap-add[] cap-drop[] device:devices[] security-opt[] tmpfs[] expose[] link:links[] group-add[] entrypoint[] sysctl:sysctls{} ulimit:ulimits{} log-opt:logging.options{} log-driver:logging.driver health-cmd:healthcheck.test health-interval:healthcheck.interval health-timeout:healthcheck.timeout health-retries:healthcheck.retries name:container_name h/hostname u/user w/workdir:working_dir restart platform pid ipc shm-size m/memory:mem_limit memory-swap:memswap_limit cpus gpus pull:pull_policy stop-signal i/interactive:stdin_open? t/tty? init? privileged? read-only? d/detach- rm- q/quiet- P/publish-all! no-healthcheck! oom-kill-disable!'.split(' ')) {
  const [, short, name, key = name.replaceAll('-', '_'), kind] = spec.match(/^(?:(.)\/)?([\w-]+?)(?::([\w.]+))?([^\w.]*)$/)
  OPTIONS[short] = OPTIONS[name] = [key, kind, name]
}

// Compose expands $NAME like the shell, so only dollars meant literally are doubled.
const literal = (text) => text.replaceAll('$', '$$$$')

/** Split like a shell. */
function split(text) {
  const out = ['']
  text = text.replace(/(^|\s)\\\s+/g, ' ').replace(/\$(\(pwd\)|\{PWD\}|PWD\b)/g, '.').trim()
  // Marks an empty word such as "", which would get lost.
  const add = (t) => t || '\0'
  for (const [, single, double, escaped, char] of text.matchAll(/'([^']*)'|"((?:\\[^]|[^"\\])*)"|\\([^])|([^])/g)) {
    if (/\s/.test(char)) out.at(-1) && out.push('')
    else out.push(out.pop() + (single != null ? add(literal(single)) : double != null ? add(double.replace(/\\(["\\`$])/g, (_, c) => literal(c))) : escaped ? literal(escaped) : (char ?? '')))
  }
  if (/(^|[^$])\$\(/.test(out.join(' '))) throw new Error('Replace $(…) with its result, such as 1000')
  return out.map((w) => w.replaceAll('\0', ''))
}

const yaml = (value, pad = '\n') =>
  Array.isArray(value)
    ? value.map((v) => `${pad}- ${yaml(v)}`).join('')
    : typeof value === 'object'
      ? Object.entries(value).map(([k, v]) => `${pad}${k}:${typeof v === 'object' ? '' : ' '}${yaml(v, pad + '  ')}`).join('')
      : value === true || (/^[a-z./][\w./@=:-]*(?<!:)$/i.test(value) && isNaN(value) && !/^(true|false|yes|no|on|off|null|y|n)$/i.test(value)) ? value : JSON.stringify(value)

function convert(command) {
  const words = split(command.match(COMMAND)?.[1] ?? '')
  const service = {}
  const volumes = {}
  const networks = {}
  const left = []

  const set = (option, value) => {
    const [key, kind, name] = OPTIONS[option] ?? []
    if (kind === '-') return
    if (name === 'mount') {
      const o = Object.fromEntries(value.split(',').map((p) => p.split(/=(.*)/)))
      value = [o.source ?? o.src, o.target ?? o.destination ?? o.dst, ('readonly' in o || 'ro' in o) && 'ro'].filter(Boolean).join(':')
      if (o.type === 'tmpfs') return left.push('--mount type=tmpfs')
    }
    if (key === 'volumes') {
      const source = value.match(/^(\w[\w.-]+):/)?.[1]
      if (source) volumes[source] = { name: source }
    }
    if (key === 'networks') {
      if (/^(host|none|bridge|container:.*)$/.test(value)) return void (service.network_mode = value)
      networks[value] = { external: true }
    }
    if (!key || kind === '!' || (key === 'gpus' && value !== 'all')) return left.push((option[1] ? '--' : '-') + option)
    const [last, part] = key.split('.').reverse()
    const at = part ? (service[part] ??= {}) : service
    if (kind === '[]') (at[last] ??= []).push(value)
    else if (kind === '{}') {
      const [k, v = ''] = value.split(/=(.*)/)
      const [soft, hard] = v.split(':')
      ;(at[last] ??= {})[k] = key === 'ulimits' && hard ? { soft, hard } : v
    } else at[last] = kind ? true : value
  }

  while (words[0]?.[0] === '-') {
    const [, dashes, body, value] = words.shift().match(/^(--?)([^=]*)=?([^]*)$/)
    // -it is two options, -p80:80 is one with its value.
    const names = dashes[1] ? [body] : [...body]
    names.some((name, i) => {
      if (/[?!-]/.test(OPTIONS[name]?.[1])) return set(name)
      set(name, (dashes[1] ? '' : body.slice(i + 1)) + value || (words.shift() ?? ''))
      return true
    })
  }

  const [image, ...args] = words
  if (!image) throw new Error('Enter a whole command, such as docker run -p 80:80 nginx')
  const name = service.container_name ?? image.split('/').pop().split(/[:@]/)[0]
  const file = { services: { [name]: { image, ...service, ...(args[0] && { command: args }) } }, volumes, networks }
  for (const k of ['volumes', 'networks']) if (!Object.keys(file[k])[0]) delete file[k]
  return (left[0] ? `# Not converted: ${left.join(', ')}\n` : '') + yaml(file).trim() + '\n'
}

export default {
  id: 'docker-run-to-compose',
  title: 'Docker Run to Compose',
  about: 'Turn a docker run command into a compose.yaml file.',
  icon: 'package',
  tags: ['Developer'],
  items: [
    {
      title: 'Convert Docker Run to Compose',
      keywords: ['docker-compose', 'yaml', 'container', 'composerize'],
      run: () => ({
        title: 'Docker Run to Compose',
        button: 'Convert',
        form: [{ name: 'command', label: 'Command', type: 'textarea', placeholder: 'docker run -d --name web -p 8080:80 nginx', check: (v) => (COMMAND.test(v) ? '' : 'Start with docker run') }],
        submit({ command }) {
          const copy = convert(command)
          return { title: 'compose.yaml', detail: '```yaml\n' + copy + '```', copy }
        },
      }),
    },
  ],
  sources: [
    {
      title: 'Docker Compose',
      match: /^(sudo )?(docker|podman) (container )?(run|create) \S/i,
      top: true,
      search(query) {
        const copy = convert(query)
        return [{ id: 'yaml', title: 'Copy as compose.yaml', subtitle: copy.split('\n').slice(1, 3).map((l) => l.trim()).join(' '), icon: 'package', copy }]
      },
    },
  ],
}

export const demo = 'docker run -d --name web -p 8080:80 nginx'
export const tests = [
  { query: 'docker run -d --name web -p 8080:80 nginx', rows: 1, then: { pick: 0, copies: 'services:\n  web:\n    image: nginx\n    container_name: web\n    ports:\n      - "8080:80"\n' } },
  {
    item: 0,
    then: [
      {
        submit: {
          command:
            'sudo docker run -dit \\\n  --restart=unless-stopped \\\n  -v pgdata:/var/lib/postgresql/data -v "$(pwd)/init":/docker-entrypoint-initdb.d:ro \\\n  -e POSTGRES_PASSWORD=\'pa$s w"d\' -e TZ \\\n  --network backend -m 512m \\\n  postgres:17 -c max_connections=200',
        },
      },
      {
        enter: true,
        copies: `services:
  postgres:
    image: postgres:17
    stdin_open: true
    tty: true
    restart: unless-stopped
    volumes:
      - pgdata:/var/lib/postgresql/data
      - ./init:/docker-entrypoint-initdb.d:ro
    environment:
      - "POSTGRES_PASSWORD=pa$$s w\\"d"
      - TZ
    networks:
      - backend
    mem_limit: "512m"
    command:
      - "-c"
      - max_connections=200
volumes:
  pgdata:
    name: pgdata
networks:
  backend:
    external: true
`,
      },
    ],
  },
  {
    item: 0,
    then: [
      {
        submit: {
          command:
            'docker run --rm --net=host --gpus all --ulimit nofile=1024:2048 --log-opt max-size=10m --log-driver json-file --health-cmd "curl -f http://localhost" --mount type=bind,src=/etc/app,dst=/app,readonly --restart no --user 1000 --blkio-weight 300 -P ghcr.io/acme/api@sha256:abc',
        },
      },
      {
        enter: true,
        copies: `# Not converted: --blkio-weight, -P
services:
  api:
    image: ghcr.io/acme/api@sha256:abc
    network_mode: host
    gpus: all
    ulimits:
      nofile:
        soft: "1024"
        hard: "2048"
    logging:
      options:
        max-size: "10m"
      driver: json-file
    healthcheck:
      test: "curl -f http://localhost"
    volumes:
      - /etc/app:/app:ro
    restart: "no"
    user: "1000"
`,
      },
    ],
  },
  { name: 'line breaks lost by pasting into the bar', query: 'docker run -d \\  -p80:80 \\  nginx:alpine', pick: 0, copies: /^services:\n  nginx:\n    image: nginx:alpine\n    ports:\n      - "80:80"\n$/ },
  { item: 0, then: [{ submit: { command: "docker run --entrypoint '' alpine echo ''" } }, { enter: true, copies: /image: alpine\n    entrypoint:\n      - ""\n    command:\n      - echo\n      - ""\n/ }] },
  { item: 0, then: { submit: { command: 'docker run --user $(id -u):$(id -g) alpine' }, fails: 'Replace $(…)' } },
  { item: 0, then: { submit: { command: "docker run alpine sh -c 'echo $(date)'" }, shows: 'echo $$(date)' } },
  { item: 0, then: { submit: { command: 'docker ps' }, shows: 'Start with docker run' } },
  { item: 0, then: { submit: { command: 'docker run -d --name web' }, fails: 'Enter a whole command' } },
  { query: 'docker ps', rows: 0 },
  {
    item: 0,
    then: [
      { submit: { command: 'docker run -d --name db -p 5432:5432 -e POSTGRES_DB=shop -v pgdata:/var/lib/postgresql/data --restart unless-stopped postgres:17' } },
      { enter: true, copies: /^services:\n  db:\n    image: postgres:17\n[^]+POSTGRES_DB=shop/, preview: true },
    ],
  },
]
