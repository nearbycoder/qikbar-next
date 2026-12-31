'use client'

/**
 * React 18 and 19. Nothing needs memoizing: rows are compared as data, and
 * functions always see the latest props and state.
 */

import { createElement, useEffect, useRef, useSyncExternalStore, type CSSProperties, type DependencyList } from 'react'
import { current, isOpen, keep, mount, watch, watchOpen, type What } from './bind.js'
import type { Bar, Config, Extension, Item, Source } from './types.js'

export { qikbar } from './bind.js'
export type * from './types.js'

export interface QikbarProps extends Omit<Config, 'inline'> {
  /** Render in place instead of as a dialog. */
  inline?: boolean
  className?: string
  style?: CSSProperties
}

/** The bar. Put it once near the root of your app. */
export function Qikbar({ inline, className, style, ...config }: QikbarProps) {
  const el = useRef<HTMLDivElement>(null)
  const bar = useRef<ReturnType<typeof mount>>(null)
  useEffect(() => {
    const { stop } = (bar.current = mount(inline ? { ...config, inline: el.current! } : config))
    return stop
  }, [inline])
  useEffect(() => bar.current!.update(inline ? { ...config, inline: el.current! } : config, true))
  return inline ? createElement('div', { ref: el, className, style }) : null
}

/** The mounted bar, or undefined until it is there. */
export const useQikbar = (): Bar | undefined => useSyncExternalStore(watch, current, () => undefined)

/** Whether the bar is open. */
export const useIsOpen = (): boolean => useSyncExternalStore(watchOpen, isOpen, () => false)

function useKeep(what: What, deps: DependencyList = [what], prefs?: Record<string, any>) {
  const kept = useRef<ReturnType<typeof keep>>(null)
  useEffect(() => {
    const { stop } = (kept.current = keep(what, prefs))
    return stop
  }, [])
  useEffect(() => kept.current!.update(what), deps)
}

/** Items that are in the bar while this component is mounted. `deps` skips the comparison until one changes. */
export const useItems = (items: Item[], deps?: DependencyList) => useKeep(items, deps)

/** A source for as long as this component is mounted. */
export const useSource = (source: Source) => useKeep(source)

/** An extension, or its registry id, for as long as this component is mounted. */
export const useExtension = (extension: Extension | string, prefs?: Record<string, any>) => useKeep(extension, undefined, prefs)
