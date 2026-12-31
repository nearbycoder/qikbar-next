import type { Labels } from '../types.js'
import { act } from './en/act.js'
import { chat } from './en/chat.js'
import { core } from './en/core.js'
import { form } from './en/form.js'
import { store } from './en/store.js'

/** Every label, for translators and tests. Each part of the interface loads only its own. */
export const en: Labels = { ...core, ...act, ...form, ...chat, ...store }
