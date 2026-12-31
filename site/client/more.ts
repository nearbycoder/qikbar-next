/** What only a few visitors ask for. A file of its own, loaded when one does. */

import type { UI } from '../../packages/qikbar/src/internal'
import { read, write } from './dom'
import { answer } from './more/bar'
import { dig } from './more/console'
import { burst, year } from './more/day'
import { ink } from './more/ink'
import { lost } from './more/lost'
import { mode } from './more/mode'
import { shelf } from './more/shelf'

export const more = {
  bar: (query: string, bar: UI) => answer(query, bar),
  console: dig,
  keys: () => ink('word'),
  lost,
  mode,
  search: shelf,
  /** Once a day, on the few days that have something. */
  day() {
    const now = new Date()
    if (document.hidden || read('day') == now.toDateString()) return
    write('day', now.toDateString())
    now.getDate() == 13 || now.getMonth() == 9 ? shelf() : burst(year(now))
  },
}
