import type { Bar, Config } from './types.js'
import { boot } from './boot.js'

export type * from './types.js'

/** Create a command bar. Safe to call on a server, where it does nothing. */
export const qikbar = (config?: Config): Bar => boot(config, () => import('./ui.js'))
export default qikbar
