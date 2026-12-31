/**
 * Build the search engine and embed it in the npm package.
 *
 *   bun engine/build.ts           write packages/qikbar/src/generated/engine.ts
 *   bun engine/build.ts --check   fail if that file was built from another source
 */
import { $ } from 'bun'
import { createHash } from 'node:crypto'
import { chmod, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { brotliCompressSync, deflateRawSync, gzipSync } from 'node:zlib'

const here = import.meta.dir
const target = join(here, '../packages/qikbar/src/generated/engine.ts')
const path = `${homedir()}/.blood/bin:${process.env.PATH}`

/**
 * What the engine is built from. The result itself can't be compared: every compiler and zlib writes
 * other bytes for the same source.
 */
const hash = createHash('sha256')
for (const file of ['engine.blood', 'package.blood', 'build.ts']) hash.update(await readFile(join(here, file)))
const stamp = `source ${hash.digest('hex').slice(0, 16)}`

if (process.argv.includes('--check')) {
  if (!(await readFile(target, 'utf8').catch(() => '')).includes(stamp)) {
    console.error('packages/qikbar/src/generated/engine.ts is stale. Run `bun engine/build.ts`.')
    process.exit(1)
  }
  process.exit()
}

/** Compile a copy, so the rest of the workspace and its dependencies don't matter. */
async function compile(): Promise<Buffer> {
  const dir = await mkdtemp(join(tmpdir(), 'qik-engine-'))
  try {
    const toolchain = (await readFile(join(here, '../workspace.blood'), 'utf8')).match(/toolchain: "[^"]+"/)![0]
    await writeFile(join(dir, 'workspace.blood'), `Workspace {\n    ${toolchain}\n    members: ["engine"]\n}\n`)
    await $`mkdir ${dir}/engine && cp ${here}/package.blood ${here}/engine.blood ${dir}/engine`
    const linker = Bun.which(process.env.BLOOD_WASM_LD ?? 'wasm-ld')
    if (!linker) throw new Error('wasm-ld was not found. Install lld.')
    // Blood exports only `@export` functions, which bring an allocator and trap reports with them.
    // `search` needs neither, so the linker exports it by name instead, and nothing else.
    const script = join(dir, 'ld')
    await writeFile(script, `#!/bin/sh\nfor a do shift; case $a in --export-if-defined=*) ;; *) set -- "$@" "$a";; esac; done\nexec '${linker}' "$@" --export=search\n`)
    await chmod(script, 0o755)
    await $`blood build qik.engine.main --target wasm32-unknown-unknown --opt z --lto full --wasm-stack-size 65536 -o ${dir}/engine.wasm`
      .cwd(dir)
      .env({ ...process.env, PATH: path, BLOOD_WASM_LD: script })
      .quiet()
    return await readFile(join(dir, 'engine.wasm'))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

/** Drop custom sections (names, producers, target features): the browser ignores them. */
function strip(wasm: Buffer): Buffer {
  const parts = [wasm.subarray(0, 8)]
  for (let at = 8; at < wasm.length;) {
    const start = at
    const id = wasm[at++]
    let size = 0
    for (let shift = 0; ; shift += 7) {
      const byte = wasm[at++]!
      size |= (byte & 127) << shift
      if (byte < 128) break
    }
    at += size
    if (id) parts.push(wasm.subarray(start, at))
  }
  return Buffer.concat(parts)
}

const wasm = strip(await compile())
const module = new WebAssembly.Module(wasm)
if (WebAssembly.Module.imports(module).length) throw new Error('The engine must not import anything.')

// Deflated, because base64 hides the repetition in WebAssembly from Brotli.
const text = deflateRawSync(wasm, { level: 9, memLevel: 9 }).toString('base64')
await Bun.write(target, `// Built from engine/engine.blood by engine/build.ts, ${stamp}. Do not edit.\n/** The search engine: deflated WebAssembly in base64. */\nexport const wasm = '${text}'\n`)
const size = (data: Buffer) => `${data.length} raw, ${gzipSync(data, { level: 9 }).length} gzip, ${brotliCompressSync(data).length} brotli`
console.log(`engine.wasm   ${size(wasm)}\nas embedded   ${size(Buffer.from(text))}`)
