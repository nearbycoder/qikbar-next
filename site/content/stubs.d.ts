/** Just enough of the packages that samples import and this repository doesn't have. Each was compared with the real one. */

declare module 'next/navigation' {
  export function useRouter(): { push(href: string): void }
}
declare module 'vue-router' {
  export const RouterView: import('vue').Component
  export function useRouter(): { push(to: string): Promise<unknown> }
}
declare module '$app/navigation' {
  export function goto(url: string | URL): Promise<void>
}
declare module 'svelte' {
  export function onMount(run: () => void | (() => void)): void
}
declare module '@solidjs/router' {
  export function useNavigate(): (to: string) => void
}
declare module '@angular/core' {
  export function Component(meta: { selector: string; imports?: unknown[]; template: string }): ClassDecorator
  export abstract class DestroyRef { abstract onDestroy(run: () => void): () => void }
  export function inject<T>(token: abstract new (...args: any[]) => T): T
}
declare module '@angular/router' {
  export class Router { navigateByUrl(url: string): Promise<boolean> }
  export class RouterOutlet {}
}
declare module '@playwright/test' {
  import type { Page } from 'playwright-core'
  export function test(title: string, run: (fixtures: { page: Page }) => Promise<void>): void
  export function expect(page: Page): { toHaveURL(url: string): Promise<void> }
}
/** The reader's own code. */
declare module '@/lib/auth' {
  export function currentUser(request: Request): Promise<{ id: string } | undefined>
}

// Nuxt imports these by itself.
declare function defineNuxtPlugin(setup: () => void): unknown
declare function useRouter(): { push(to: string): Promise<unknown> }

// Svelte's runes and the parts of its markup that the check turns into code.
declare function $props(): any
declare function $state<T>(value: T): T
declare function $effect(run: () => void | (() => void)): void

// The script tag.
interface WindowEventMap {
  qikbar: CustomEvent<import('@qikbar/qikbar').Bar>
}

// A CDN serves the same package.
declare module 'https://cdn.jsdelivr.net/*' {
  export const qikbar: typeof import('@qikbar/qikbar').qikbar
}
