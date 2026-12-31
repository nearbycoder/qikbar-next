// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { chmodSync, mkdirSync, readFileSync, statSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { transformSync } from 'esbuild'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, deps, LATIN, PKG, project, type Files } from './projects'

afterEach(cleanup)

const TAG = '<script src="https://qikbar.com/q.js" async></script><!-- added by qikbar -->'
const HTML = '<!doctype html>\n<html>\n  <head>\n    <title>Home</title>\n  </head>\n  <body>\n    <p>Hi</p>\n  </body>\n</html>\n'

interface Case {
  files: Files
  args?: string[]
  /** Files that must change or appear, with text they must hold. */
  want: Record<string, (string | RegExp)[]>
  installs?: string | false
}

const CASES: Record<string, Case> = {
  'Next.js app router': {
    files: {
      'package.json': deps('next', 'react'), 'tsconfig.json': '{}', 'pnpm-lock.yaml': '',
      'src/app/layout.tsx': `import type { Metadata } from "next";\nimport {\n  Geist,\n  Geist_Mono,\n} from "next/font/google";\nimport "./globals.css";\n\nexport default function RootLayout({ children }: { children: React.ReactNode }) {\n  return (\n    <html lang="en">\n      <body>\n        {children}\n      </body>\n    </html>\n  );\n}\n`,
      'src/app/page.tsx': '', 'src/app/(site)/pricing/page.tsx': '', 'src/app/settings/billing/page.tsx': '', 'src/app/blog/[slug]/page.tsx': '', 'src/app/@modal/x/page.tsx': '', 'src/app/api/hi/route.ts': '',
    },
    args: ['--ai'],
    want: {
      'src/app/layout.tsx': ['import "./globals.css";\nimport { CommandBar } from "./qikbar"; // added by qikbar\n', '        {children}\n        <CommandBar />{/* added by qikbar */}\n      </body>'],
      'src/app/qikbar.tsx': ['"use client";', 'title: "Home", href: "/", icon: "home"', 'href: "/pricing"', 'title: "Billing", href: "/settings/billing", section: "Settings"', 'router.push(href)', '  ai: "/api/qikbar",', /^(?![^]*slug)(?![^]*modal)(?![^]*\/hi)/],
      'src/app/api/qikbar/route.ts': ['export const POST = answer;', 'process.env.ANTHROPIC_API_KEY', 'authorize'],
    },
    installs: `pnpm add ${PKG}`,
  },
  'Next.js app router on one line': {
    files: { 'package.json': deps('next'), 'app/layout.js': `export default function L({ children }) {\n\treturn <html><body>{children}</body></html>\n}\n`, 'app/page.js': '' },
    want: { 'app/layout.js': [/^import \{ CommandBar \} from '.\/qikbar' \/\/ added by qikbar\nexport/, '{children}<CommandBar />{/* added by qikbar */}</body>'], 'app/qikbar.jsx': ["\n\titems: ["] },
  },
  'Next.js pages router without _app': {
    files: { 'package.json': deps('next'), 'tsconfig.json': '{}', 'pages/index.tsx': '', 'pages/about.tsx': '', 'pages/_document.tsx': '', 'pages/api/x.ts': '' },
    args: ['--ai'],
    want: { 'pages/_app.tsx': ["import '../qikbar' // added by qikbar", 'pageProps'], 'qikbar.ts': ['/about', 'Router.push'], 'pages/api/qikbar.ts': ["runtime: 'edge'"] },
  },
  Nuxt: {
    files: { 'package.json': deps('nuxt'), 'tsconfig.json': '{}', 'yarn.lock': '', 'app/app.vue': '', 'app/pages/index.vue': '', 'app/pages/team.vue': '', 'app/pages/p/[id].vue': '' },
    args: ['--ai'],
    want: { 'app/plugins/qikbar.client.ts': ['defineNuxtPlugin', "href: '/team', icon: 'users'"], 'server/api/qikbar.post.ts': ['toWebRequest'] },
    installs: `yarn add ${PKG}`,
  },
  SvelteKit: {
    files: { 'package.json': deps('@sveltejs/kit', 'svelte'), 'bun.lock': '', 'src/routes/+page.svelte': '', 'src/routes/(app)/inbox/+page.svelte': '', 'src/routes/u/[id]/+page.svelte': '' },
    args: ['--ai'],
    want: { 'src/hooks.client.js': ["import './lib/qikbar' // added by qikbar\n"], 'src/lib/qikbar.js': ["href: '/inbox'", 'start({', 'goto(href)'], 'src/routes/api/qikbar/+server.js': ["from '$app/env/private'", 'key: ANTHROPIC_API_KEY', 'authorize: () => dev'], 'src/env.js': ['ANTHROPIC_API_KEY: {'] },
    installs: `bun add ${PKG}`,
  },
  'SvelteKit 2': {
    files: { 'package.json': deps('@sveltejs/kit').replace('^20', '^2'), 'src/routes/+page.svelte': '' },
    args: ['--ai'],
    want: { 'src/hooks.client.js': [], 'src/lib/qikbar.js': [], 'src/routes/api/qikbar/+server.js': ["from '$env/dynamic/private'", "from '$app/environment'"] },
  },
  Astro: {
    files: {
      'package.json': deps('astro'), 'astro.config.mjs': "export default defineConfig({\n  base: '/docs',\n})\n",
      'src/layouts/Base.astro': '---\nconst { title } = Astro.props\n---\n<html>\n  <head><ClientRouter /></head>\n  <body>\n    <slot />\n  </body>\n</html>\n',
      'src/pages/index.astro': '', 'src/pages/guide/start.md': '', 'src/pages/[...slug].astro': '',
    },
    args: ['--ai'],
    want: { 'src/layouts/Base.astro': ["    <script>import '../qikbar'</script>{/* added by qikbar */}\n  </body>"], 'src/qikbar.js': ["href: '/docs/'", '/docs/guide/start', 'astro:transitions/client'], 'src/pages/api/qikbar.js': ['prerender = false'] },
  },
  'React Router': {
    files: {
      'package.json': deps('@react-router/dev', 'react-router'), 'tsconfig.json': '{}', 'app/routes.ts': 'export default [index("routes/home.tsx"), route("about", "routes/about.tsx"), route("u/:id", "routes/u.tsx")]',
      'app/root.tsx': 'import { Outlet } from "react-router";\n\nexport function Layout() {\n  return (\n    <html>\n      <body>\n        <Outlet />\n      </body>\n    </html>\n  );\n}\n',
    },
    want: { 'app/root.tsx': ['<CommandBar />{/* added by qikbar */}\n      </body>'], 'app/qikbar.tsx': ['useNavigate } from "react-router"', 'href: "/about"', /^(?![^]*u\/)/] },
  },
  Remix: {
    files: { 'package.json': deps('@remix-run/react'), 'app/root.jsx': 'export default () => <html><body><Outlet /></body></html>\n', 'app/routes/_index.jsx': '', 'app/routes/_auth.login.jsx': '', 'app/routes/_auth.jsx': '', 'app/routes/blog.$slug.jsx': '', 'app/routes/blog._index.jsx': '', 'app/routes/me/route.jsx': '' },
    want: { 'app/root.jsx': ['CommandBar'], 'app/qikbar.jsx': ["href: '/login', icon: 'lock'", "href: '/blog'", "href: '/me'", '@remix-run/react'] },
  },
  'TanStack Start': {
    files: { 'package.json': deps('@tanstack/react-start', 'vite'), 'tsconfig.json': '{}', 'src/routes/__root.tsx': "import { Scripts } from '@tanstack/react-router'\n\nexport const Root = () => (\n  <html>\n    <body>\n      <Scripts />\n    </body>\n  </html>\n)\n", 'src/routes/index.tsx': '', 'src/routes/posts.index.tsx': '', 'src/routes/posts.$id.tsx': '', 'src/routes/(info)/about.tsx': '', 'src/routes/_in/account.tsx': '', 'src/routes/api/hi.ts': '' },
    args: ['--ai'],
    want: {
      'src/routes/__root.tsx': ["import { CommandBar } from '../qikbar' // added by qikbar", '<CommandBar />{/* added by qikbar */}\n    </body>'],
      'src/qikbar.tsx': ["href: '/posts'", "href: '/about'", "href: '/account'", 'router.history.push(href)', /^(?![^]*\$id)(?![^]*hi')/],
      'src/routes/api/qikbar.ts': ["createFileRoute('/api/qikbar')"],
    },
  },
  SolidStart: {
    files: { 'package.json': deps('@solidjs/start', 'solid-js'), 'src/entry-client.jsx': '// @refresh reload\nimport { mount } from "@solidjs/start/client";\n', 'src/routes/index.jsx': '', 'src/routes/about.jsx': '' },
    want: { 'src/entry-client.jsx': ['import "./qikbar"; // added by qikbar'], 'src/qikbar.js': ['/solid"', 'popstate', '/about'] },
  },
  Docusaurus: {
    files: { 'package.json': deps('@docusaurus/core'), 'docusaurus.config.js': "const config = {\n  baseUrl: '/project/',\n};\n", 'docs/intro.md': '', 'src/pages/index.js': '' },
    want: { 'src/theme/Root.js': ["href: '/project/'", "'/project/docs/intro'", 'useHistory', '{children}'] },
  },
  VitePress: {
    files: { 'package.json': deps('vitepress'), 'docs/.vitepress/config.mts': 'export default {}', 'docs/index.md': '', 'docs/guide/intro.md': '', 'docs/README.md': '' },
    want: { 'docs/.vitepress/theme/index.js': ["import '../qikbar' // added by qikbar", 'DefaultTheme'], 'docs/.vitepress/qikbar.js': ["'/guide/intro.html'", "href: '/'"] },
  },
  Gatsby: {
    files: { 'package.json': deps('gatsby', 'react'), 'gatsby-browser.js': 'exports.onClientEntry = () => {}\n', 'src/pages/index.js': '', 'src/pages/404.js': '', 'src/pages/{Post.slug}.js': '' },
    want: { 'gatsby-browser.js': ["require('./src/qikbar') // added by qikbar\nexports"], 'src/qikbar.js': ['gatsby', /^(?![^]*404)(?![^]*Post)/] },
  },
  Angular: {
    files: { 'package.json': deps('@angular/core', 'typescript'), 'tsconfig.json': '{}', 'src/index.html': HTML, 'src/main.ts': "import { bootstrapApplication } from '@angular/platform-browser';\n\nbootstrapApplication(App);\n" },
    want: { 'src/main.ts': ["import './qikbar'; // added by qikbar"], 'src/qikbar.ts': ['index: true', `from '${PKG}';`] },
  },
  'Vite and React': {
    files: { 'package.json': deps('vite', 'react', 'react-router-dom'), 'index.html': '<div id="root"></div>\n<script type="module" src="/src/main.jsx"></script>\n', 'src/main.jsx': "import App from './App'" },
    want: { 'src/main.jsx': ["import './qikbar' // added by qikbar\nimport App from './App'"], 'src/qikbar.js': ['popstate', '/react'] },
  },
  'Vite and Vue': {
    files: { 'package.json': deps('vite', 'vue', 'vue-router'), 'src/main.js': "import { createApp } from 'vue'\r\nimport router from './router'\r\n\r\ncreateApp(App).use(router)\r\n", 'src/router/index.js': 'export default router' },
    want: { 'src/main.js': ["from './router'\r\nimport './qikbar' // added by qikbar\r\n\r\n"], 'src/qikbar.js': ["import router from './router'\r\n", 'router.push(href)', '/vue'] },
  },
  'Create React App with --script': {
    files: { 'package.json': deps('react-scripts', 'react'), 'src/index.js': '', 'public/index.html': HTML },
    args: ['--script'], want: { 'public/index.html': [`    ${TAG}\n  </head>`] }, installs: false,
  },
  'Next.js with --script': {
    files: { 'package.json': deps('next'), 'app/layout.jsx': 'export default () => (\n  <html>\n    <body>\n      {children}\n    </body>\n  </html>\n)\n' },
    args: ['--script'], want: { 'app/layout.jsx': ['      <script src="https://qikbar.com/q.js" async></script>{/* added by qikbar */}\n    </body>'] }, installs: false,
  },
  'plain HTML': {
    files: { 'index.html': HTML, 'blog/a.html': HTML.replace('Home', 'It\'s a post - Acme').replace(/\n/g, '\r\n'), 'min.html': '<!DOCTYPE html><html><head><title>Mini</title></head><body></body></html>', 'part.html': '<p>x</p>', 'node_modules/x/index.html': HTML },
    want: { 'index.html': [`    <script src="qikbar.js" defer></script>${TAG}\n  </head>`], 'blog/a.html': [`<script src="../qikbar.js" defer></script>${TAG}\r\n`], 'min.html': [`<title>Mini</title><script src="qikbar.js" defer></script>${TAG}</head>`], 'qikbar.js': [`title: "It's a post", href: page('blog/a.html')`, "title: 'Mini'", 'index: false'] },
    installs: false,
  },
  'one page': { files: { 'index.html': HTML }, want: { 'index.html': [TAG] }, installs: false },
  Hugo: { files: { 'hugo.toml': '', 'layouts/partials/head.html': '<head>\n</head>\n', 'layouts/partials/foot.html': '</body>\n</html>\n' }, want: { 'layouts/partials/head.html': [`  ${TAG}\n</head>`] }, installs: false },
  Jekyll: { files: { '_config.yml': '', '_layouts/default.html': HTML }, want: { '_layouts/default.html': [TAG] }, installs: false },
  Eleventy: { files: { 'package.json': deps('@11ty/eleventy'), '_includes/base.njk': HTML }, want: { '_includes/base.njk': [TAG] }, installs: false },
  'WordPress theme': { files: { 'style.css': '/*\nTheme Name: Acme\n*/', 'functions.php': "<?php\nadd_theme_support( 'menus' );\n", 'header.php': '<head>\n</head>' }, want: { 'functions.php': [/^<\?php\nadd_action\( 'wp_footer'.*\/\/ added by qikbar\nadd_theme/] }, installs: false },
  // PHP stops with an error when anything comes before `declare` or `namespace`.
  'WordPress theme with strict types': { files: { 'style.css': 'Theme Name: Acme', 'functions.php': '<?php\r\n/** Acme */\r\ndeclare( strict_types=1 );\r\n\r\nnamespace Acme;\r\n\r\nuse WP_Post;\r\n' }, want: { 'functions.php': [/namespace Acme;\r\nadd_action\(.*\/\/ added by qikbar\r\n\r\nuse/] }, installs: false },
  'WordPress block theme': { files: { 'style.css': 'Theme Name: Acme', 'templates/index.html': '<!-- wp:post-title /-->' }, want: { 'functions.php': [/^<\?php\nadd_action\( 'wp_footer'.*\n$/] }, installs: false },
  Laravel: { files: { artisan: '', 'package.json': deps('vite', 'vue'), 'resources/js/app.js': '', 'resources/views/layouts/app.blade.php': HTML, 'resources/views/emails/hi.blade.php': HTML }, want: { 'resources/views/layouts/app.blade.php': [TAG] }, installs: false },
  Rails: { files: { 'bin/rails': '', 'app/views/layouts/application.html.erb': HTML, 'app/views/layouts/mailer.html.erb': HTML }, want: { 'app/views/layouts/application.html.erb': [TAG] }, installs: false },
  Django: { files: { 'manage.py': '', 'shop/templates/base.html': HTML, 'shop/templates/list.html': '{% extends "base.html" %}' }, want: { 'shop/templates/base.html': [TAG] }, installs: false },
}

describe.each(Object.entries(CASES))('%s', (_, { files, args = [], want, installs = `npm install ${PKG}` }) => {
  it('sets up, changes nothing the second time, and is removed without a trace', () => {
    const p = project(files)
    const before = p.files()

    const dry = p.run(['--dry-run', ...args])
    expect(dry.err).toBe('')
    expect(dry.status).toBe(0)
    expect(dry.out).toContain('Dry run')
    expect(p.files()).toEqual(before)
    expect(p.log()).toEqual([])

    const first = p.run(['--yes', ...args])
    expect(first.err).toBe('')
    expect(first.status).toBe(0)
    expect(p.log()).toEqual(installs ? [installs] : [])
    const after = p.files()
    const changed = Object.keys(after).filter(f => after[f] !== before[f] && !f.endsWith('/') && f !== 'package.json')
    expect(changed.sort()).toEqual(Object.keys(want).sort())
    for (const [file, texts] of Object.entries(want)) {
      for (const t of texts) typeof t === 'string' ? expect(p.read(file)).toContain(t) : expect(p.read(file)).toMatch(t)
      if (/\.[jt]sx?$/.test(file)) transformSync(p.read(file), { loader: /tsx?$/.test(file) ? 'tsx' : 'jsx' })
      if (files[file]?.includes('\r\n')) expect(p.read(file)).not.toMatch(/[^\r]\n/)
    }

    const second = p.run(['--yes', ...args])
    expect(second.status).toBe(0)
    expect(second.out).toContain('already set up')
    expect(p.files()).toEqual(after)

    const undo = p.run(['remove', '--yes'])
    expect(undo.err).toBe('')
    expect(undo.status).toBe(0)
    expect(p.files()).toEqual(before)
    expect(p.log().length).toBe(installs ? 2 : 0)
    expect(p.run(['remove', '--yes']).out).toContain('Nothing here')
  })
})

describe('init', () => {
  const vite = { 'package.json': deps('vite'), 'src/main.js': "import './style.css'\n" }

  it('takes out only its own tag, next to scripts of the site', () => {
    const html = '<html><head><script src="app.js"></script><script>x()</script></head><body></body></html>'
    for (const files of [{ 'index.html': html }, { 'index.html': html, 'about.html': html }] as Files[]) {
      const p = project(files)
      const before = p.files()
      p.run(['--yes'])
      expect(p.read('index.html')).toContain('<script>x()</script><script src="')
      p.run(['remove', '--yes'])
      expect(p.files()).toEqual(before)
    }
  })

  it('takes out what a formatter moved to other lines', () => {
    const split = (text: string) => text.replace(/<\/script>(?=<)/g, '</script>\n    ').replace('<CommandBar />{', '<CommandBar />\n        {')
    let p = project({ 'index.html': HTML.replace('  </head>', '    <script src="app.js"></script>\n  </head>'), 'about.html': HTML })
    const before = p.files()
    p.run(['--yes'])
    for (const file of ['index.html', 'about.html']) p.write(file, split(p.read(file)))
    expect(p.read('index.html')).toMatch(/<\/script>\n +<!-- added by qikbar -->/)
    p.run(['remove', '--yes'])
    expect(p.files()).toEqual(before)

    p = project({ 'package.json': deps('next', 'react'), 'app/page.js': '', 'app/layout.js': 'export default function L({ children }) {\n  return (\n    <html>\n      <body>\n        {children}\n      </body>\n    </html>\n  )\n}\n' })
    const next = p.files()
    p.run(['--yes'])
    p.write('app/layout.js', split(p.read('app/layout.js')))
    p.run(['remove', '--yes'])
    expect(p.files()).toEqual(next)
  })

  it('changes nothing when it can not take out everything', () => {
    const p = project({ 'package.json': deps('next', 'react'), 'app/page.js': '', 'app/layout.js': 'export default ({ children }) => <html><body>{children}</body></html>\n' })
    p.run(['--yes'])
    p.write('app/layout.js', p.read('app/layout.js').replace('<CommandBar />', '<CommandBar theme="nord" />'))
    const before = p.files()
    const { status, err } = p.run(['remove', '--yes'])
    expect(status).toBe(1)
    expect(err).toContain('app/layout.js was edited')
    expect(p.files()).toEqual(before)
  })

  it('keeps the bytes of a page that is not UTF-8', () => {
    const p = project({ 'index.html': '' })
    p.write('index.html', LATIN)
    const before = p.files()
    p.run(['--yes'])
    expect(p.files()['index.html']).toContain('Caf\xe9</title>\n  <script src="https://qikbar.com/q.js"')
    p.run(['remove', '--yes'])
    expect(p.files()).toEqual(before)
  })

  it('asks for --yes when there is no terminal', () => {
    const p = project(vite)
    const before = p.files()
    const { status, err } = p.run([])
    expect(status).toBe(1)
    expect(err).toContain('--yes')
    expect(p.files()).toEqual(before)
  })

  it('never replaces a file it did not make', () => {
    const p = project({ ...vite, 'src/qikbar.js': '// mine\n' })
    const before = p.files()
    const { status, err } = p.run(['--yes'])
    expect(status).toBe(1)
    expect(err).toContain('src/qikbar.js exists')
    expect(p.files()).toEqual(before)
  })

  it('changes nothing when installing fails', () => {
    const p = project(vite)
    const before = p.files()
    expect(p.run(['--yes'], { FAIL: '1' }).err).toContain('failed')
    expect(p.files()).toEqual(before)
  })

  it('keeps edits, and leaves a package that was already there', () => {
    const p = project({ ...vite, 'package.json': deps('vite', PKG) })
    const before = p.files()
    p.run(['--yes'])
    expect(p.log()).toEqual([])
    p.write('src/qikbar.js', p.read('src/qikbar.js').replace("'Copy link to this page'", "'Edited'"))
    expect(p.run(['--yes']).out).toContain('already set up')
    expect(p.read('src/qikbar.js')).toContain('Edited')
    p.run(['remove', '--yes'])
    expect(p.log()).toEqual([])
    expect(p.files()).toEqual(before)
  })

  it('keeps a package.json without a final newline as it was', () => {
    const p = project({ ...vite, 'package.json': deps('vite').trimEnd() })
    const before = p.files()
    p.run(['--yes'])
    p.run(['remove', '--yes'])
    expect(p.files()).toEqual(before)
  })

  it('leaves a package that other code uses', () => {
    const p = project(vite)
    p.run(['--yes'])
    p.write('src/other.js', `import { qikbar } from '${PKG}'\n`)
    expect(p.run(['remove', '--yes']).out).toContain('src/other.js still uses')
    expect(p.log().length).toBe(1)
  })

  it('does nothing where the bar is used by hand', () => {
    const p = project({ ...vite, 'src/main.js': `import { qikbar } from '${PKG}'\nqikbar()\n` })
    expect(p.run(['--yes']).out).toContain('already used in src/main.js')
    expect(p.log()).toEqual([])
  })

  it('adds --ai later', () => {
    const p = project({ 'package.json': deps('nuxt'), 'pages/index.vue': '' })
    p.run(['--yes'])
    expect(p.read('plugins/qikbar.client.js')).toContain("// ai: '/api/qikbar',")
    p.run(['--yes', '--ai'])
    expect(p.has('server/api/qikbar.post.js')).toBe(true)
    expect(p.read('plugins/qikbar.client.js')).toMatch(/^    ai: '\/api\/qikbar',$/m)
    expect(project(vite).run(['--ai', '--dry-run']).out).toContain('--ai was ignored')
  })

  it('points from a monorepo root to its apps', () => {
    const p = project({ 'package.json': '{"workspaces":["apps/*"]}', 'yarn.lock': '', 'apps/web/package.json': deps('vite'), 'apps/web/src/main.js': '' })
    expect(p.run(['--yes']).err).toContain(`cd apps/web && npx ${PKG}`)
    expect(p.run(['--yes', '--cwd', 'apps/web']).status).toBe(0)
    expect(p.log()).toEqual([`yarn add ${PKG}`])
    expect(p.has('apps/web/src/qikbar.js')).toBe(true)
  })

  it('does not write through a link that leaves the project', () => {
    const outside = project({ 'main.js': '' })
    const p = project({ 'package.json': deps('vite'), 'index.html': '<script type="module" src="/src/main.js"></script>' })
    symlinkSync(outside.dir, join(p.dir, 'src'))
    const { status, err } = p.run(['--yes'])
    expect(status).toBe(1)
    expect(err).toContain('outside this project')
    expect(outside.files()).toEqual({ 'main.js': '' })
  })

  it('ignores closing tags in comments and scripts, and keeps the file mode', () => {
    const page = '<html><head>\n<!-- </head> -->\n<script>s = "</head>"</script>\n</head><body></body></html>'
    const p = project({ 'index.html': page })
    chmodSync(join(p.dir, 'index.html'), 0o640)
    p.run(['--yes'])
    expect(p.read('index.html')).toBe(page.replace('</script>\n</head>', `</script>\n  ${TAG}\n</head>`))
    expect(statSync(join(p.dir, 'index.html')).mode & 0o777).toBe(0o640)
  })

  it('does not print hundreds of pages', () => {
    const p = project(Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`p${i}.html`, HTML])))
    const { out } = p.run(['--yes'])
    expect(out).toContain('…and 31 more files')
    expect(out.split('\n').length).toBeLessThan(35)
    expect(p.read('p9.html')).toContain('q.js')
  })

  it.skipIf(process.getuid?.() === 0)('changes nothing when a file or folder is read-only', () => {
    const p = project({ 'index.html': HTML, 'z/index.html': HTML })
    const before = p.files()
    for (const [path, mode] of [['z/index.html', 0o444], ['z', 0o555]] as const) {
      chmodSync(join(p.dir, path), mode)
      const { status, err } = p.run(['--yes'])
      expect(err).toBe('Error: z/index.html is read-only. Nothing was changed.\n')
      expect(status).toBe(1)
      expect(p.files()).toEqual(before)
      chmodSync(join(p.dir, path), 0o755)
    }
  })

  it('says what to do in an empty folder, and rejects unknown options', () => {
    expect(project({}).run(['--yes']).err).toContain('No website was found')
    expect(project({}).run(['--force-it']).err).toContain('no option --force-it')
    expect(project({}).run(['constructor']).err).toContain('no command')
  })
})

// ─── The shell script ───────────────────────────────────────────────────────

const SETUP = fileURLToPath(new URL('../../../site/public/setup', import.meta.url))
const which = (name: string) => spawnSync('sh', ['-c', `command -v ${name}`], { encoding: 'utf8' }).stdout.trim()
const SHELLS = ['sh', 'dash', 'bash', 'busybox'].filter(s => which('setsid') && which(s))

describe.each(SHELLS)('setup script in %s', shell => {
  /** Only what a system without Node has. */
  const sandbox = (p: ReturnType<typeof project>) => {
    const bin = join(p.bin, 'tools')
    mkdirSync(bin)
    for (const tool of ['find', 'sort', 'grep', 'sed', 'awk', 'tail', 'cp', 'mv', 'rm', 'cat']) 
      // BusyBox brings its own tools, which differ from GNU's.
      symlinkSync(shell === 'busybox' && tool !== 'find' ? which(shell) : which(tool), join(bin, tool))
    // `setsid` takes the terminal away, so /dev/tty can't be opened.
    return (args: string[], input = readFileSync(SETUP, 'utf8')) => {
      const { status, stdout, stderr } = spawnSync(which('setsid'), ['-w', which(shell), ...(shell === 'busybox' ? ['sh'] : []), '-s', '--', ...args], { cwd: p.dir, input, encoding: 'utf8', env: { PATH: bin } })
      return { status, out: stdout, err: stderr }
    }
  }
  const site: Files = {
    'index.html': HTML,
    'a b/it\'s $x.html': HTML.replace(/\n/g, '\r\n'),
    'tabs.php': '<html>\n<head>\n\t<title>x</title>\n</head>\n<body></body>\n</html>',
    'min.html': '<!DOCTYPE html><html><head></head><body></body></html>',
    'nohead.html': '<body>\n<script>s = "</head>"</script>\n<!-- </body> -->\n</body>\n',
    'footer.php': '</body>\n</html>\n', 'part.html': '<p>x</p>\n',
    'mail/x.html': HTML, 'node_modules/x.html': HTML, '.git/x.html': HTML, 'notes.txt': '</head>',
  }

  it('adds the tag, changes nothing the second time, and takes it out again', () => {
    const p = project(site)
    chmodSync(join(p.dir, 'index.html'), 0o640)
    const run = sandbox(p)
    const before = p.files()

    const dry = run(['--dry-run'])
    expect(dry).toMatchObject({ status: 0, err: '' })
    expect(dry.out).toContain("  a b/it's $x.html\n")
    expect(p.files()).toEqual(before)

    const ask = run([])
    expect(ask.status).toBe(1)
    expect(ask.err).toContain('--yes')
    expect(p.files()).toEqual(before)

    expect(run(['--yes'])).toMatchObject({ status: 0, err: '' })
    const after = p.files()
    expect(Object.keys(after)).toEqual(Object.keys(before))
    expect(Object.keys(after).filter(f => after[f] !== before[f]).sort()).toEqual(["a b/it's $x.html", 'index.html', 'min.html', 'nohead.html', 'tabs.php'])
    expect(p.read('index.html')).toBe(HTML.replace('  </head>', `    ${TAG}\n  </head>`))
    expect(p.read("a b/it's $x.html")).toBe(HTML.replace('  </head>', `    ${TAG}\n  </head>`).replace(/\n/g, '\r\n'))
    expect(p.read('tabs.php')).toBe(site['tabs.php']!.replace('</head>', `\t${TAG}\n</head>`))
    expect(p.read('min.html')).toContain(`<head>${TAG}</head>`)
    expect(p.read('nohead.html')).toContain(`-->\n  ${TAG}\n</body>`)
    expect(statSync(join(p.dir, 'index.html')).mode & 0o777).toBe(0o640)

    expect(run(['--yes']).out).toContain('already set up')
    expect(p.files()).toEqual(after)

    expect(run(['--remove', '--yes'])).toMatchObject({ status: 0, err: '' })
    expect(p.files()).toEqual(before)
    expect(run(['remove', '--yes']).out).toContain('Nothing here')
  })

  it('takes out only its own tag, also when a formatter moved it', () => {
    const p = project({ 'min.html': '<html><head><script src="app.js"></script></head></html>\n', 'index.html': HTML })
    p.write('latin.html', LATIN)
    const run = sandbox(p)
    const before = p.files()
    run(['--yes'])
    p.write('index.html', p.read('index.html').replace('</script><!--', '</script>\n    <!--'))
    expect(run(['--remove', '--yes'])).toMatchObject({ status: 0, err: '' })
    expect(p.files()).toEqual(before)
    run(['--yes'])
    p.write('index.html', p.read('index.html').replace('</script><!--', '</script >\n<!--'))
    expect(run(['--remove', '--yes'])).toMatchObject({ status: 1, err: 'The tag was edited here, so take it out by hand:\n./index.html\n' })
  })

  it('and the CLI undo each other', () => {
    const p = project({ 'index.html': HTML })
    const run = sandbox(p)
    run(['--yes'])
    p.run(['remove', '--yes'])
    expect(p.read('index.html')).toBe(HTML)
    p.run(['--yes'])
    run(['--remove', '--yes'])
    expect(p.read('index.html')).toBe(HTML)
  })

  it('uses a footer template when no file has a </head>', () => {
    const p = project({ 'footer.php': '</main>\n</body>\n', 'readme.txt': '' })
    sandbox(p)(['--yes'])
    expect(p.read('footer.php')).toBe(`</main>\n  ${TAG}\n</body>\n`)
  })

  it('does nothing when cut off anywhere', () => {
    const p = project({ 'index.html': HTML })
    const run = sandbox(p)
    const script = readFileSync(SETUP, 'utf8')
    for (let i = 1; i < 40; i++) run(['--yes'], script.slice(0, Math.floor((script.length - 11) * i / 39)))
    expect(p.read('index.html')).toBe(HTML)
  })

  it.skipIf(process.getuid?.() === 0)('changes nothing when a page is read-only', () => {
    const p = project({ 'a.html': HTML, 'z b.html': HTML })
    chmodSync(join(p.dir, 'z b.html'), 0o444)
    expect(sandbox(p)(['--yes'])).toMatchObject({ status: 1, err: 'Nothing was changed, because these files or their folders are read-only:\n  z b.html\n' })
    expect(p.read('a.html')).toBe(HTML)
  })

  it('explains what it cannot do', () => {
    const run = sandbox(project({}))
    expect(run(['--yes']).err).toContain('No page with a </head>')
    expect(run(['add', 'uuid']).err).toContain('"add" needs Node 18')
  })

  it('hands over to npx when there is Node', () => {
    const p = project({ 'index.html': HTML })
    spawnSync(which(shell), [...(shell === 'busybox' ? ['sh'] : []), '-s', '--', '--dry-run', 'a b'], { cwd: p.dir, input: readFileSync(SETUP), env: { ...process.env, PATH: `${p.bin}:${process.env.PATH}` } })
    expect(p.log()).toEqual([`npx --yes ${PKG}@latest --dry-run a b`])
    expect(p.read('index.html')).toBe(HTML)
  })
})
