/** Throwaway projects for the CLI and setup script tests. */
import { spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const CLI = fileURLToPath(new URL('../bin/qikbar.mjs', import.meta.url))
export const PKG = '@qikbar/qikbar'

const made: string[] = []
export const cleanup = () => made.splice(0).forEach(d => rmSync(d, { recursive: true, force: true }))

const temp = () => {
  const dir = mkdtempSync(join(tmpdir(), 'qikbar-test-'))
  made.push(dir)
  return dir
}

export type Files = Record<string, string>
/** A page in an old encoding: `é` is one byte, which is not UTF-8. */
export const LATIN = Buffer.from('<html><head><title>Caf\xe9</title>\n</head><body>\xa9 \xfcber</body></html>\n', 'latin1')

/** Every file with its bytes. */
export function snapshot(dir: string, at = ''): Files {
  const out: Files = {}
  for (const e of readdirSync(join(dir, at), { withFileTypes: true })) {
    const file = at ? `${at}/${e.name}` : e.name
    if (e.isDirectory()) Object.assign(out, { [file + '/']: '' }, snapshot(dir, file))
    else out[file] = readFileSync(join(dir, file), 'latin1')
  }
  return out
}

export function project(files: Files) {
  const dir = temp()
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, file)), { recursive: true })
    writeFileSync(join(dir, file), text)
  }
  // Package managers that log what they were asked and edit package.json as npm does, without a network.
  const bin = temp()
  const log = join(bin, 'log')
  for (const name of ['npm', 'pnpm', 'yarn', 'bun', 'npx']) {
    writeFileSync(join(bin, name), `#!/bin/sh
echo "${name} $*" >> '${log}'
[ -z "$FAIL" ] || exit 1
case "$1" in
  install|add) '${process.execPath}' -e 'const fs=require("fs"),p=JSON.parse(fs.readFileSync("package.json"));(p.dependencies??={})["${PKG}"]="^1.0.0";fs.writeFileSync("package.json",JSON.stringify(p,null,2)+"\\n")';;
  uninstall|remove) '${process.execPath}' -e 'const fs=require("fs"),p=JSON.parse(fs.readFileSync("package.json"));delete p.dependencies["${PKG}"];fs.writeFileSync("package.json",JSON.stringify(p,null,2)+"\\n")';;
esac
`)
    chmodSync(join(bin, name), 0o755)
  }
  const run = (args: string[], env: Record<string, string> = {}) => {
    const { status, stdout, stderr } = spawnSync(process.execPath, [CLI, ...args], {
      cwd: dir, encoding: 'utf8', env: { ...process.env, npm_config_user_agent: '', NO_COLOR: '1', ...env, PATH: `${bin}:${process.env.PATH}` },
    })
    return { status, out: stdout, err: stderr }
  }
  return {
    dir, bin, run,
    read: (file: string) => readFileSync(join(dir, file), 'utf8'),
    has: (file: string) => existsSync(join(dir, file)),
    write: (file: string, text: string | Uint8Array) => writeFileSync(join(dir, file), text),
    log: () => (existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n') : []),
    files: () => snapshot(dir),
  }
}

export const deps = (...names: string[]) => JSON.stringify({ name: 'app', dependencies: Object.fromEntries(names.map(n => [n, '^20.0.0'])) }, null, 2) + '\n'
