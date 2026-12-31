import { vi } from 'vitest'
import type { Frame, UI } from '../src/internal'
import { en } from '../src/labels/en'
import type { Config, Context, Labels } from '../src/types'

/** A stand-in for the interface core that follows `internal.ts`. */
export function fakeUI(config: Config = {}) {
  const host = document.createElement('div')
  document.body.append(host)
  const root = host.attachShadow({ mode: 'open' })
  const data = new Map<string, unknown>()
  const saved = { get: (k: string) => structuredClone(data.get(k)) as any, set: (k: string, v: unknown) => void data.set(k, structuredClone(v)) }
  const ctx = {
    args: {}, prefs: {}, query: '', signal: new AbortController().signal,
    go: vi.fn(), copy: vi.fn(async () => true), close: vi.fn(), render: vi.fn(), push: vi.fn(),
  } as unknown as Context
  const ui = {
    root, config, saved, styles: {} as Record<string, string>,
    frame: { ctx, query: '', args: {}, owner: { prefs: {}, store: saved } } as Frame,
    t: (k: keyof Labels, v?: Record<string, string | number>) => en[k].replace(/\{(\w+)\}/g, (_, n) => String(v?.[n])),
    words: () => {},
    style: (k: string, css: string) => void (ui.styles[k] = css),
    close: vi.fn(), open: vi.fn(), push: vi.fn(), settle: vi.fn(), refresh: vi.fn(), announce: vi.fn(), emit: vi.fn(),
    toast: vi.fn(), confirm: vi.fn(async () => true), owner: () => ui.frame.owner, context: () => ctx,
    pop: vi.fn(() => void (ui.frame.view = undefined)),
    addManifest: vi.fn(() => vi.fn()), settings: vi.fn(),
  }
  const body = document.createElement('div')
  root.append(body)
  return { ui: ui as unknown as UI & typeof ui, host: body, ctx, frame: ui.frame }
}

export const tick = () => new Promise((r) => setTimeout(r, 30))
