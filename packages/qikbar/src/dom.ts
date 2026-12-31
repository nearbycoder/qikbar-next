/** Create an element. Functions become listeners (`onclick`), `true` an empty attribute; null and false are skipped. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props?: Record<string, unknown> | null,
  ...children: (Node | string | null | undefined | false)[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag)
  for (const k in props) {
    const v = props[k]
    if (v == null || v === false) continue
    if (typeof v === 'function') (el as any)[k] = v
    else el.setAttribute(k, v === true ? '' : String(v))
  }
  for (const c of children) if (c || c === '') el.append(c)
  return el
}

/** True for http(s), mailto and relative URLs. Everything else, such as `javascript:`, is refused. */
export const safe = (url: string) => /^(https?:|mailto:|[^:/?#]*([/?#]|$))/i.test(url.trim())
