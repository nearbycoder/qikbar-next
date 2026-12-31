// @vitest-environment node
import { expect, it } from 'vitest'

it('does nothing on a server', async () => {
  const { qikbar } = await import('../src/index')
  const bar = qikbar({ items: [{ title: 'One' }], inline: '#bar', store: true })
  bar.open()
  bar.add({ title: 'Two' })()
  await bar.preload()
  expect(bar.isOpen).toBe(false)
  expect(bar.items()).toHaveLength(1)
  bar.destroy()
})
