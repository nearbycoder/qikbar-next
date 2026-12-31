import type { Labels } from '../types.js'

const languages: Record<string, () => Promise<{ default: Labels }>> = {
  es: () => import('./es.js'),
  fr: () => import('./fr.js'),
  de: () => import('./de.js'),
  pt: () => import('./pt.js'),
  it: () => import('./it.js'),
  nl: () => import('./nl.js'),
  ja: () => import('./ja.js'),
  zh: () => import('./zh.js'),
  ko: () => import('./ko.js'),
}

/** The bundled translation for a tag such as `"pt-BR"`. Undefined means English, which is already loaded. */
export async function labels(tag: string): Promise<Labels | undefined> {
  return (await languages[tag.toLowerCase().split(/[-_]/)[0]!]?.())?.default
}
