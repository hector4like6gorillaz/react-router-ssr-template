import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

/**
 * false en el SSR y durante la hidratación; true en cuanto React terminó
 * de hidratar (y en cualquier montaje posterior en el cliente).
 * Usa useSyncExternalStore para no provocar diferencias de hidratación.
 */
const useHydrated = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )

export default useHydrated
