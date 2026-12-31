# Contributing

Bug reports, extensions, themes, docs and fixes are welcome.

## Setup

You need [Bun](https://bun.sh) 1.4, Node 22 or newer, [Blood](https://github.com/anomalyco/blood) 0.0.28, `clang` and `lld`.

```sh
bun install
bun run build       # engine, extensions, package and website
bun run typecheck
bun run test
bun run dev         # the website on http://localhost:3000
```

Without Blood you can still work on the package and the extensions: the compiled engine is in the repository.

```sh
bun run build:ext && bun run build:lib
bun run --filter @qikbar/qikbar test
bun run test:ext
```

These drive a real browser. They need a build and Chrome (`CHROME=/path`), or Playwright's Firefox with `BROWSER=firefox`:

```sh
bun packages/qikbar/test/browser/run.ts   # the bar
bun site/browser.ts                       # the website, its server, and a page that uses q.js
bun extensions/browser.ts weather         # an extension with live data
```

## Where things are

[ARCHITECTURE.md](ARCHITECTURE.md) has the map, the rules and the size budgets. Tests check the budgets.

- An extension: [extensions/README.md](extensions/README.md). Not sure about an idea? [Propose it first](https://github.com/nearbycoder/qikbar-next/issues/new?template=extension.yml).
- A theme: add it to `packages/qikbar/src/themes.ts` and to `ThemeName` in `types.ts`.
- The docs: `site/content/docs`. `bun run test:docs` checks every sample, link and name in them. `api.md` comes from the comments in `types.ts`: change those, then run `bun site/content/check.ts --write`.
- A translation: `packages/qikbar/src/labels`.
- The search engine: `engine/engine.blood`, then `bun run build:engine`, and commit the generated file.
- The logo: `bun site/brand.ts` writes the icons from one drawing.

## Pull requests

Add or change a test, update the docs when behavior changes, and keep each request to one thing.

## Releases

The website deploys itself from `main`. The npm package is published when a version tag is pushed:

1. Change `version` in `packages/qikbar/package.json`, in a pull request.
2. After the merge, tag it:

```sh
git fetch origin && git tag v1.1.0 origin/main && git push origin v1.1.0
```

[A workflow](.github/workflows/release.yml) builds and tests the package, publishes it with a statement of where it was built, and writes the release on GitHub. A version with a dash, such as `1.1.0-beta.1`, is published as `next`.
