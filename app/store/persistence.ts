import {
  createAction,
  type Reducer,
  type UnknownAction,
} from '@reduxjs/toolkit'

/**
 * Mecanismo propio y pequeño de persistencia opt-in (sin redux-persist).
 * La configuración (qué se persiste) está en ./persist.config.ts.
 *
 * Este módulo no importa nada de la app para poder probarse aislado.
 */

/** slice → true (todo el slice) | lista de claves del slice. */
export type PersistWhitelist = Record<string, true | readonly string[]>

export interface PersistOptions {
  whitelist: PersistWhitelist
  version: number
  keyPrefix: string
  /** Inyectable para pruebas; por defecto window.localStorage. */
  storage?: Pick<
    Storage,
    'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'
  >
  debounceMs?: number
}

type PlainObject = Record<string, unknown>

const isPlainObject = (value: unknown): value is PlainObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/* ============================================================
 * GUARDA DE DATOS SENSIBLES
 * ============================================================ */

const SENSITIVE_KEY =
  /token|secret|passw(or)?d|jwt|authorization|credential|cookie|session|api[-_]?key/i

const JWT_LIKE = /^eyJ[\w-]+\.[\w-]+\.[\w-]*$/

export const isSensitiveKey = (key: string) => SENSITIVE_KEY.test(key)

/**
 * Devuelve una copia sin claves sensibles ni valores con forma de JWT, y
 * la lista de rutas descartadas (para avisar en consola).
 */
export const stripSensitive = (
  value: unknown,
  path = '',
  dropped: string[] = [],
): { value: unknown; dropped: string[] } => {
  if (typeof value === 'string' && JWT_LIKE.test(value)) {
    dropped.push(path || '(raíz)')
    return { value: undefined, dropped }
  }

  if (Array.isArray(value)) {
    const items = value
      .map(
        (item, index) =>
          stripSensitive(item, `${path}[${index}]`, dropped).value,
      )
      .filter((item) => item !== undefined)
    return { value: items, dropped }
  }

  if (isPlainObject(value)) {
    const result: PlainObject = {}
    for (const [key, child] of Object.entries(value)) {
      const childPath = path ? `${path}.${key}` : key
      if (isSensitiveKey(key)) {
        dropped.push(childPath)
        continue
      }
      const cleaned = stripSensitive(child, childPath, dropped).value
      if (cleaned !== undefined) result[key] = cleaned
    }
    return { value: result, dropped }
  }

  return { value, dropped }
}

/* ============================================================
 * SELECCIÓN SEGÚN LISTA BLANCA
 * ============================================================ */

const pickSlice = (
  slice: PlainObject,
  rule: true | readonly string[],
): PlainObject | null => {
  if (rule === true) return slice
  const partial: PlainObject = {}
  for (const key of rule) {
    if (key in slice) partial[key] = slice[key]
  }
  return Object.keys(partial).length > 0 ? partial : null
}

/** Extrae del estado solo lo permitido por la lista blanca, ya sin datos sensibles. */
export const selectPersistable = (
  state: unknown,
  whitelist: PersistWhitelist,
): { value: PlainObject; dropped: string[] } => {
  const picked: PlainObject = {}
  if (!isPlainObject(state)) return { value: picked, dropped: [] }

  for (const [sliceName, rule] of Object.entries(whitelist)) {
    const slice = state[sliceName]
    const selected = isPlainObject(slice) ? pickSlice(slice, rule) : null
    if (selected) picked[sliceName] = selected
  }

  const { value, dropped } = stripSensitive(picked)
  return { value: value as PlainObject, dropped }
}

/* ============================================================
 * REHIDRATACIÓN
 * ============================================================ */

export const rehydrate = createAction<PlainObject>('persistence/rehydrate')

/** Envuelve el reducer raíz para aplicar lo rehidratado (merge superficial por slice). */
export const withRehydrate =
  <S>(
    reducer: Reducer<S, UnknownAction, Partial<S>>,
  ): Reducer<S, UnknownAction, Partial<S>> =>
  (state, action) => {
    const next = reducer(state, action)
    if (!rehydrate.match(action) || !isPlainObject(next)) return next

    const merged: PlainObject = { ...next }
    for (const [sliceName, persisted] of Object.entries(action.payload)) {
      const current = merged[sliceName]
      if (isPlainObject(current) && isPlainObject(persisted)) {
        merged[sliceName] = { ...current, ...persisted }
      }
    }
    return merged as S
  }

/* ============================================================
 * LECTURA / ESCRITURA EN localStorage
 * ============================================================ */

const storageKey = (options: PersistOptions) =>
  `${options.keyPrefix}${options.version}`

const getStorage = (options: PersistOptions) => {
  if (options.storage) return options.storage
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null // p. ej. cookies/storage bloqueados por el navegador
  }
}

const hasEntries = (whitelist: PersistWhitelist) =>
  Object.keys(whitelist).length > 0

const warnDropped = (dropped: string[]) => {
  if (dropped.length > 0) {
    console.error(
      `[persistence] Se ignoraron campos sensibles que no se pueden persistir: ${dropped.join(', ')}`,
    )
  }
}

/** Borra versiones anteriores del estado persistido. */
const removeOldVersions = (options: PersistOptions) => {
  const storage = getStorage(options)
  if (!storage) return
  try {
    const current = storageKey(options)
    const stale: string[] = []
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i)
      if (key?.startsWith(options.keyPrefix) && key !== current) stale.push(key)
    }
    stale.forEach((key) => storage.removeItem(key))
  } catch {
    /* almacenamiento no disponible */
  }
}

export const loadPersistedState = (
  options: PersistOptions,
): PlainObject | null => {
  const storage = getStorage(options)
  if (!storage || !hasEntries(options.whitelist)) return null
  try {
    const raw = storage.getItem(storageKey(options))
    if (!raw) return null
    // No se confía en lo guardado: se vuelve a filtrar por lista blanca y guarda.
    const { value, dropped } = selectPersistable(
      JSON.parse(raw),
      options.whitelist,
    )
    warnDropped(dropped)
    return Object.keys(value).length > 0 ? value : null
  } catch (error) {
    console.warn('[persistence] Estado persistido ilegible; se descarta', error)
    return null
  }
}

export const savePersistedState = (
  state: unknown,
  options: PersistOptions,
): string | null => {
  const storage = getStorage(options)
  if (!storage) return null
  try {
    const { value, dropped } = selectPersistable(state, options.whitelist)
    warnDropped(dropped)
    const serialized = JSON.stringify(value)
    storage.setItem(storageKey(options), serialized)
    return serialized
  } catch (error) {
    console.warn('[persistence] No se pudo guardar el estado', error)
    return null
  }
}

export const clearPersistedState = (options: PersistOptions) => {
  const storage = getStorage(options)
  try {
    storage?.removeItem(storageKey(options))
  } catch {
    /* almacenamiento no disponible */
  }
}

interface MinimalStore {
  getState: () => unknown
  dispatch: (action: UnknownAction) => unknown
  subscribe: (listener: () => void) => () => void
}

/**
 * Llamar SOLO en el cliente y después de hidratar (useEffect): rehidrata
 * y empieza a guardar los cambios (con debounce). Devuelve la limpieza.
 */
export const setupPersistence = (
  store: MinimalStore,
  options: PersistOptions,
) => {
  removeOldVersions(options)

  if (!hasEntries(options.whitelist)) {
    clearPersistedState(options)
    return () => {}
  }

  const persisted = loadPersistedState(options)
  if (persisted) store.dispatch(rehydrate(persisted))

  let lastSerialized: string | null = null
  let timer: ReturnType<typeof setTimeout> | undefined

  const flush = () => {
    timer = undefined
    const { value } = selectPersistable(store.getState(), options.whitelist)
    const serialized = JSON.stringify(value)
    if (serialized === lastSerialized) return
    lastSerialized = savePersistedState(store.getState(), options)
  }

  // Reescribe de inmediato lo rehidratado ya saneado (descarta lo que no
  // esté en la lista blanca o sea sensible si el storage fue manipulado).
  flush()

  const unsubscribe = store.subscribe(() => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(flush, options.debounceMs ?? 250)
  })

  const onPageHide = () => {
    if (timer) {
      clearTimeout(timer)
      flush()
    }
  }
  window.addEventListener('pagehide', onPageHide)

  return () => {
    unsubscribe()
    window.removeEventListener('pagehide', onPageHide)
    onPageHide()
  }
}
