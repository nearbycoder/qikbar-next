// @vitest-environment node
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { transformSync } from 'esbuild'
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest'
import { cleanup, CLI, deps, PKG, project } from './projects'

const uuid = 'var $={id:"uuid",title:"UUID"};export{$ as default};'
const weather = "const x = 1\nexport default {\n  id: 'weather',\n  title: 'Weather',\n}\n"
const hash = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 8)
const extensions = [
  { id: 'uuid', title: 'UUID Generator', about: 'Make random UUIDs.', tags: ['Developer'], v: hash(uuid), size: 210 },
  { id: 'weather', title: 'Weather\x1b[31m', about: 'Forecasts.', tags: ['Live'], v: 'x', size: 700, net: ['api.open-meteo.com'], try: 'weather in tokyo' },
  { id: 'changed', title: 'Changed', about: 'Bad checksum.', tags: ['Fun'], v: '00000000' },
  { id: 'switch', title: 'Switch', about: 'A reserved word.', tags: ['Fun'], v: hash(uuid) },
  { id: '../../escape', title: 'Bad', about: '' },
]
const files: Record<string, string> = {
  '/x/index.json': JSON.stringify({ v: 1, extensions }),
  '/x/uuid.js': uuid, '/x/switch.js': uuid, '/x/changed.js': uuid,
  '/x/src/weather.js': weather,
  '/huge/index.json': '"' + 'x'.repeat(9 << 20) + '"',
  '/bad/index.json': '{}',
}
let server: Server
let base = ''
beforeAll(async () => {
  server = createServer((req, res) => {
    const body = files[req.url!]
    body ? res.end(body) : res.writeHead(404).end('no')
  })
  await new Promise<void>(r => server.listen(0, '127.0.0.1', r))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})
afterAll(() => void server.close())
afterEach(cleanup)

// The registry runs in this process, so the CLI must not block it.
const run = (p: ReturnType<typeof project>, args: string[], registry = base + '/x') =>
  new Promise<{ status: number | null; out: string; err: string }>(done => {
    const child = spawn(process.execPath, [CLI, ...args], { cwd: p.dir, env: { ...process.env, NO_COLOR: '1', npm_config_user_agent: '', QIKBAR_REGISTRY: registry, PATH: `${p.bin}:${process.env.PATH}` } })
    let out = '', err = ''
    child.stdout.on('data', d => (out += d))
    child.stderr.on('data', d => (err += d))
    child.on('close', status => done({ status, out, err }))
  })

const vite = { 'package.json': deps('vite'), 'src/main.js': "import './style.css'\n" }

it('lists, searches and describes extensions', async () => {
  const p = project({})
  const all = await run(p, ['list'])
  expect(all.out).toMatch(/uuid +Make random UUIDs\.\n/)
  expect(all.out).toContain('4 extensions')
  expect(all.out).not.toContain('escape')
  expect(JSON.parse((await run(p, ['list', 'developer', '--json'])).out).map((e: any) => e.id)).toEqual(['uuid'])
  const { out } = await run(p, ['info', 'weather'])
  expect(out).toContain('api.open-meteo.com')
  expect(out).toContain('weather in tokyo')
  expect(out).not.toContain('\x1b')
})

it('copies extensions into the project, wires them, and takes them out again', async () => {
  const p = project(vite)
  await run(p, ['--yes'])
  const before = p.files()
  const { status, out, err } = await run(p, ['add', 'uuid', 'weather', 'switch', '--yes'])
  expect(err).toBe('')
  expect(status).toBe(0)
  expect(out).toMatch(/Added UUID Generator, Weather.*\. Open the bar and try "weather in tokyo"\.\n$/)
  expect(p.read('src/extensions/uuid.js')).toBe(`// UUID Generator, from ${base}/x/uuid.js. Added by qikbar.\n/* eslint-disable */\n${uuid}\n`)
  expect(p.read('src/extensions/weather.js')).toContain("title: 'Weather'")
  const starter = p.read('src/qikbar.js')
  expect(starter).toContain("import weather from './extensions/weather.js'\n")
  expect(starter).toContain('  use: [uuid, weather, switchExtension],')
  transformSync(starter)
  const after = p.files()
  expect((await run(p, ['add', 'uuid', '--yes'])).out).toContain('Nothing was changed')
  expect(p.files()).toEqual(after)
  await run(p, ['remove', 'weather', 'switch', '--yes'])
  expect(p.read('src/qikbar.js')).toContain('  use: [uuid],')
  await run(p, ['remove', 'uuid', '--yes'])
  expect(p.files()).toEqual(before)
  await run(p, ['add', 'uuid', 'weather', '--yes'])
  expect(await run(p, ['remove', 'uuid', 'weather', '--yes'])).toMatchObject({ status: 0, err: '' })
  expect(p.files()).toEqual(before)
  await run(p, ['add', 'uuid', 'weather', '--yes'])
  expect(await run(p, ['remove', '--yes'])).toMatchObject({ status: 0, err: '' })
  expect(p.has('src/extensions')).toBe(false)
  expect(p.read('src/main.js')).toBe(vite['src/main.js'])
})

it('types extensions in a TypeScript project', async () => {
  const p = project({ 'package.json': deps(PKG), 'tsconfig.json': '{}' })
  const { out } = await run(p, ['add', 'uuid', 'weather', '--yes', '-d', 'lib/ext'])
  for (const id of ['uuid', 'weather']) {
    const code = p.read(`lib/ext/${id}.ts`)
    expect(code).toContain(`// @ts-nocheck\n`)
    expect(code).toContain(`const extension: import('${PKG}').Extension = `)
    expect(code).toMatch(/\nexport default extension\n$/)
    transformSync(code, { loader: 'ts' })
  }
  expect(out).toContain("import uuid from './lib/ext/uuid'")
  expect(out).toContain('qikbar({ use: [uuid, weather] })')
})

it('keeps your copy unless told otherwise', async () => {
  const p = project({ 'package.json': deps(PKG), 'x/uuid.js': '// mine\n' })
  expect((await run(p, ['add', 'uuid', '--yes', '--dir=x'])).out).toContain('--force')
  expect(p.read('x/uuid.js')).toBe('// mine\n')
  await run(p, ['add', 'uuid', '--yes', '--dir=x', '-f'])
  expect(p.read('x/uuid.js')).toContain('UUID')
})

it('adds ids to the script tag', async () => {
  const p = project({ 'index.html': '<html><head>\n</head></html>\n' })
  await run(p, ['--yes'])
  const before = p.files()
  await run(p, ['add', 'uuid', 'weather', '--yes'])
  expect(p.read('index.html')).toContain('<script src="https://qikbar.com/q.js" async data-use="uuid weather"></script><!-- added by qikbar -->')
  expect((await run(p, ['add', 'uuid', '--yes'])).out).toContain('Already added')
  await run(p, ['remove', 'uuid', 'weather', '--yes'])
  expect(p.files()).toEqual(before)
  await run(p, ['add', 'uuid', '--yes'])
  await run(p, ['remove', '--yes'])
  expect(p.read('index.html')).toBe('<html><head>\n</head></html>\n')
})

it('refuses what it should', async () => {
  const p = project({ 'package.json': deps(PKG) })
  const before = p.files()
  const fails = async (args: string[], text: string, registry?: string) => {
    const { status, err } = await run(p, [...args, '--yes'], registry)
    expect(err).toContain(text)
    expect(status).toBe(1)
    expect(p.files()).toEqual(before)
  }
  await fails(['add', '../../escape'], 'not an extension id')
  await fails(['add', 'uuidd'], 'Did you mean "uuid"?')
  await fails(['add', 'zzzzzz'], 'There is no extension')
  await fails(['add', 'changed'], 'checksum')
  await fails(['add', 'uuid', '--dir', '../out'], 'outside this project')
  await fails(['add'], 'Name an extension')
  await fails(['list'], 'https', 'http://example.com/x')
  await fails(['list'], 'https', 'file:///etc')
  await fails(['list'], 'not a URL', 'nope')
  await fails(['list'], 'larger than', base + '/huge')
  await fails(['list'], 'not an extension registry', base + '/bad')
  await fails(['list'], 'Could not reach', 'http://127.0.0.1:1')
  expect((await run(project({}), ['add', 'uuid', '--yes'])).err).toContain('not set up here')
})

it('checks a setup', async () => {
  const p = project(vite)
  const empty = await run(p, ['doctor'])
  expect(empty.status).toBe(1)
  expect(empty.out).toContain('Not set up here')
  await run(p, ['--yes'])
  const { out } = await run(p, ['doctor'])
  expect(out).toContain('ok  src/qikbar.js is loaded')
  expect(out).toContain('bad Not installed. Run: npm install')
  p.write('src/main.js', '')
  expect((await run(p, ['doctor'])).out).toContain('Nothing loads src/qikbar.js')
  const page = project({ 'index.html': '<html><head>\n<meta http-equiv="Content-Security-Policy" content="script-src \'self\'">\n</head></html>' })
  await run(page, ['--yes'])
  const csp = await run(page, ['doctor'])
  expect(csp.out).toContain('blocks the script')
  expect(csp.status).toBe(1)
})

it('prints its version and help', async () => {
  const p = project({})
  expect((await run(p, ['-v'])).out).toMatch(/^\d+\.\d+\.\d+/)
  expect((await run(p, ['--help'])).out).toContain('doctor')
})
