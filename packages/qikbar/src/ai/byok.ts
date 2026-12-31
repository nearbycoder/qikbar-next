import type { AIProvider, FormView } from '../types.js'
import { claude } from './claude.js'
import { gemini } from './gemini.js'
import { openai } from './openai.js'

const VENDORS = {
  claude: 'Claude',
  openai: 'OpenAI',
  gemini: 'Gemini',
  other: 'Other (OpenAI-compatible)',
}

export type Vendor = keyof typeof VENDORS

export interface ByokOptions {
  /** Which services to offer. Default: all. */
  vendors?: Vendor[]
  /** `localStorage` key. Default `"qik:key"`. */
  id?: string
}

/** Https only, except on this machine. */
const badUrl = (url: string) =>
  url && !/^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1|\[::1\])([:/]|$))/.test(url) ? 'Use an https:// address.' : undefined

/** "Bring your own key": users enter their key once. It is kept in their browser and sent only to the service they picked. */
export function byok(o: ByokOptions = {}): AIProvider {
  const id = o.id ?? 'qik:key'
  const vendors = o.vendors ?? (Object.keys(VENDORS) as Vendor[])
  const read = (): Record<string, string> | undefined => {
    try {
      return JSON.parse(localStorage.getItem(id)!) ?? undefined
    } catch {}
  }
  return {
    id: 'byok',
    get model() {
      return read()?.model
    },
    setup(edit): FormView | undefined {
      const now = read()
      if (now && !edit) return
      return {
        title: 'AI key',
        form: [
          { name: 'vendor', label: 'Service', type: 'select', options: vendors.map((value) => ({ value, title: VENDORS[value] })), value: now?.vendor ?? vendors[0] },
          {
            name: 'key', label: 'API key', type: 'password', optional: true, value: now?.key,
            help: 'Stays in this browser and is sent only to the service. Leave empty to remove it.',
            check: (key, v) => (!key && !now && v.vendor !== 'other' ? 'Enter your key.'
              : key && key === now?.key && v.vendor !== now?.vendor ? `This key is for ${VENDORS[now!.vendor as Vendor]}.` : undefined),
          },
          { name: 'model', label: 'Model', optional: true, value: now?.model, placeholder: 'Default', check: (m, v) => (!m && v.vendor === 'other' ? 'Enter a model name.' : undefined) },
          ...(vendors.includes('other')
            ? [{
                name: 'url', label: 'Address', optional: true, value: now?.url, placeholder: 'http://localhost:11434/v1',
                check: (url: string, v: Record<string, any>) => (v.vendor !== 'other' ? undefined : url ? badUrl(url) : 'Enter the address of the API.'),
              }]
            : []),
        ],
        submit(v) {
          if (v.key || v.vendor === 'other') localStorage.setItem(id, JSON.stringify(v))
          else localStorage.removeItem(id)
        },
      }
    },
    async *stream(req) {
      const s = read()
      if (!s) throw new Error('Add your AI key first.')
      const options = { key: s.key || undefined, model: s.model || undefined }
      const url = s.url?.replace(/\/+$/, '')
      if (s.vendor === 'other' && (!url || badUrl(url))) throw new Error('Check the address in the AI settings.')
      yield* (s.vendor === 'claude' ? claude(options) : s.vendor === 'gemini' ? gemini(options) : openai(s.vendor === 'other' ? { ...options, url } : options)).stream(req)
    },
  }
}
