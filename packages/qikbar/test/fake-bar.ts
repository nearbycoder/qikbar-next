/** A stand-in for `qikbar()` that records what the bindings ask for. */
import type { Bar, BarEvent, Config } from '../src/types'

export interface FakeBar extends Bar {
  config: any
  added: any[]
  log: string[]
}
export const bars: FakeBar[] = []

export function qikbar(config: Config = {}): Bar {
  const handlers = new Set<(e: BarEvent) => void>()
  const added: any[] = []
  const log: string[] = []
  let isOpen = false
  const show = (v: boolean) => {
    isOpen = v
    handlers.forEach(h => h({ type: v ? 'open' : 'close' }))
  }
  const bar = {
    config: { ...config }, added, log,
    get isOpen() { return isOpen },
    open: () => show(true),
    close: () => show(false),
    add(what: any) {
      log.push('add')
      added.push(what)
      return () => {
        const i = added.indexOf(what)
        if (i >= 0) added.splice(i, 1), log.push('remove')
      }
    },
    set(c: any) {
      log.push('set ' + Object.keys(c))
      Object.assign(bar.config, c)
    },
    items: () => [...(bar.config.items ?? []), ...added.flat()],
    on(h: any) {
      handlers.add(h)
      return () => handlers.delete(h)
    },
    destroy: () => void bars.splice(bars.indexOf(bar as any), 1),
  } as any
  bars.push(bar)
  return bar
}
