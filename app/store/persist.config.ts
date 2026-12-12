import type { PersistWhitelist } from './persistence'
import type { RootState } from './index'

/**
 * ============================================================
 * PERSISTENCIA OPT-IN DE REDUX (lista blanca)
 * ============================================================
 *
 * Por defecto TODO el estado de Redux vive solo en memoria.
 * Para persistir algo en localStorage, agrégalo aquí:
 *
 *   ui: ['sidebarCollapsed'],          // solo esas claves del slice
 *   miSlice: true,                     // el slice completo
 *
 * Reglas:
 * - Nunca persistas tokens ni secretos: una guarda descarta cualquier
 *   clave cuyo nombre parezca sensible (token, secret, password, jwt,
 *   session, cookie, credential, authorization, apiKey) y cualquier
 *   valor con forma de JWT, aunque esté en esta lista.
 * - Si cambias la forma de lo persistido, sube PERSIST_VERSION: los
 *   datos de versiones anteriores se descartan.
 * - Se rehidrata en el cliente DESPUÉS de hidratar React, así que el
 *   primer render (SSR) usa los valores por defecto del slice.
 * ============================================================
 */

type Whitelist = {
  [K in keyof RootState]?: true | ReadonlyArray<keyof RootState[K] & string>
}

export const persistWhitelist: Whitelist = {
  // (vacío por defecto: nada se persiste)
}

export const PERSIST_VERSION = 1

export const PERSIST_KEY_PREFIX = 'app-state:v'

// Comprobación de tipos: la lista blanca tipada es compatible con la genérica.
export const persistConfig: {
  whitelist: PersistWhitelist
  version: number
  keyPrefix: string
} = {
  whitelist: persistWhitelist as PersistWhitelist,
  version: PERSIST_VERSION,
  keyPrefix: PERSIST_KEY_PREFIX,
}
