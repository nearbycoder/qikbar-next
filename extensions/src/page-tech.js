/** Name and sign. A sign is part of a loaded address, or starts with $ for a global and with ! for a selector. */
const SIGNS = {
  Framework: `Next.js=/_next/
Nuxt=/_nuxt/
Astro=/_astro/
Gatsby=!#___gatsby
Remix=$__remixContext
React Router=$__reactRouterContext
SvelteKit=/_app/immutable/
Svelte=![class*=svelte-]
Vue=![data-v-app]
Angular=![ng-version]
AngularJS=![ng-app],.ng-scope
Alpine.js=![x-data]
htmx=$htmx
Turbo=$Turbo
jQuery=$jQuery
Lit=$litElementVersions
Three.js=$__THREE__
D3=$d3
Vite dev server=/@vite/client`,
  'Site builder': `WordPress=/wp-content/
Shopify=$Shopify
Webflow=!html[data-wf-site]
Squarespace=static1.squarespace.com
Wix=static.parastorage.com
Drupal=$Drupal
Joomla=$Joomla`,
  Design: `Bootstrap=$bootstrap
Google Fonts=fonts.googleapis.com
Adobe Fonts=use.typekit.net
Font Awesome=fontawesome`,
  Analytics: `Google Analytics=googletagmanager.com/gtag/
Google Tag Manager=googletagmanager.com/gtm.js
Plausible=plausible.io/js/
Matomo=$_paq
Fathom=cdn.usefathom.com
Hotjar=static.hotjar.com
Microsoft Clarity=clarity.ms/tag/
PostHog=$posthog
Segment=cdn.segment.com
Meta Pixel=connect.facebook.net
Cloudflare Analytics=static.cloudflareinsights.com
Vercel Analytics=/_vercel/insights/`,
  Service: `Sentry=$__SENTRY__
Intercom=$Intercom
HubSpot=js.hs-scripts.com
Stripe=js.stripe.com
reCAPTCHA=/recaptcha/
Cloudflare Turnstile=challenges.cloudflare.com`,
}

const versions = {
  jQuery: () => window.jQuery.fn?.jquery,
  Angular: () => document.querySelector('[ng-version]').getAttribute('ng-version'),
  Lit: () => window.litElementVersions[0],
  'Three.js': () => window.__THREE__,
  'Next.js': () => window.next?.version,
}

function rows() {
  const addresses = [...document.querySelectorAll('script[src], link[href], iframe[src]')].map((el) => el.src || el.href).concat(window.performance.getEntriesByType('resource').map((e) => e.name))
  // An element with an id is a global too: <div id="d3"> is not D3.
  const known = (value) => value !== undefined && !(value instanceof window.Element || value instanceof window.HTMLCollection)
  const has = (sign) => (sign[0] === '$' ? known(window[sign.slice(1)]) : sign[0] === '!' ? document.querySelector(sign.slice(1)) : addresses.some((a) => a.includes(sign)))
  const row = (name, kind, version) => ({ title: name, subtitle: version && `Version ${version}`, hint: kind, icon: 'puzzle', copy: version ? `${name} ${version}` : name })
  const found = Object.entries(SIGNS).flatMap(([kind, lines]) =>
    lines.split('\n').flatMap((line) => {
      const at = line.indexOf('=')
      const name = line.slice(0, at)
      return has(line.slice(at + 1)) ? row(name, kind, versions[name]?.()) : []
    }),
  )
  // React and Tailwind leave no name behind, only their marks.
  if ([...document.querySelectorAll('body, body *')].slice(0, 500).some((el) => Object.keys(el).some((k) => /^__?react(Container|Fiber|Root)/.test(k)))) found.unshift(row('React', 'Framework'))
  const style = getComputedStyle(document.body)
  if (['ring-shadow', 'translate-x', 'border-style'].some((k) => style.getPropertyValue('--tw-' + k))) found.push(row('Tailwind CSS', 'Design'))
  const by = document.querySelector('meta[name="generator" i]')?.content
  if (by) found.unshift({ ...row(by, 'Made with'), id: 'generator' })
  return found
}

export default {
  id: 'page-tech',
  title: 'What Is This Page Built With?',
  about: 'Detect the frameworks, analytics and services a page uses.',
  icon: 'puzzle',
  tags: ['Page'],
  items: [
    {
      title: 'Page Technology',
      keywords: ['built with', 'framework', 'stack', 'detect', 'wappalyzer', 'cms', 'react', 'wordpress', 'analytics'],
      run: () => ({ title: 'Built With', placeholder: 'Find a tool', empty: 'Nothing known was found. It may be plain HTML, or hide its tools well.', list: rows() }),
    },
  ],
}

export const demo = 'page technology'

const html = '<html><head><meta name="generator" content="WordPress 6.7"><link href="https://site.example/wp-content/a.css"><script src="https://www.googletagmanager.com/gtag/js?id=1"></script></head><body><p ng-version="19.1.0">x</p></body></html>'
export const tests = [
  {
    html: '<html><head><script src="https://site.example/_next/static/main.js"></script><script src="https://js.stripe.com/v3/"></script><script src="https://plausible.io/js/script.js"></script><link href="https://fonts.googleapis.com/css2?family=Inter"></head><body><p>x</p></body></html>',
    before: ({ window }) => void Object.assign(window, { next: { version: '15.1.0' }, __SENTRY__: {} }), item: 0, preview: true, rows: 5, first: 'Next.js', shows: ['Version 15.1.0', 'Google Fonts', 'Plausible', 'Sentry', 'Stripe'],
  },
  { html, item: 0, rows: 4, first: 'WordPress 6.7', shows: ['Made with', 'Site builder', 'Google Analytics', 'Angular', 'Version 19.1.0'], then: { pick: 'Angular', copies: 'Angular 19.1.0' } },
  { before: ({ window }) => void Object.assign(window, { jQuery: { fn: { jquery: '3.7.1' } } }), item: 0, rows: 1, first: 'jQuery', shows: '3.7.1' },
  { html: '<div>x</div>', before: ({ document }) => void (document.querySelector('div').__reactFiber$a1 = {}), item: 0, first: 'React' },
  { html: '<style>*{--tw-ring-shadow:0 0 #0000}</style><p>x</p>', item: 0, rows: 1, first: 'Tailwind CSS' },
  { html: '<p id="d3">x</p>', before: ({ window, document }) => void (window.d3 = document.querySelector('p')), item: 0, rows: 0 },
  { html: '<p>x</p>', item: 0, rows: 0, shows: 'Nothing known' },
]
