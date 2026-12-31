export const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)
export const all = <T extends HTMLElement>(selector: string, from: ParentNode = document) => [...from.querySelectorAll<T>(selector)]
export const read = (key: string) => {
  try { return localStorage.getItem(key) } catch { return null }
}
export const write = (key: string, value: string) => {
  try { localStorage.setItem(key, value) } catch {}
}
