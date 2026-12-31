/** Every built-in icon name, for docs and tests. The interface does not load this. */
import { common } from './icons.js'
import { more } from './icons-more.js'

export const iconNames: string[] = [...Object.keys(common), ...Object.keys(more)].sort()
