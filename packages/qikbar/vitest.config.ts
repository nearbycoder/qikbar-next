import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Tests that need a page start with `// @vitest-environment happy-dom`.
  test: { include: ['test/*.test.ts'] },
})
