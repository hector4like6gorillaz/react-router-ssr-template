import { useCallback, useState } from 'react'
import { Outlet } from 'react-router'
import SplashModule from '~/features/splash/pages/SplashModule'
import useHydrated from '~/shared/hooks/useHydrated'

/**
 * Splash de arranque (solo en carga completa / refresh duro).
 *
 * - El usuario ya viene confirmado desde el servidor: el loader raíz llama
 *   a /me (con refresh si hace falta) ANTES de enviar el HTML.
 * - El HTML del SSR incluye el contenido real de la página y, encima, el
 *   splash. Cuando React termina de hidratar (JS cargado, app interactiva)
 *   el splash se desvanece y se desmonta.
 * - En navegaciones del cliente este layout ya está montado e hidratado,
 *   así que el splash no vuelve a aparecer (la revalidación de /me ocurre
 *   en segundo plano vía shouldRevalidate del root).
 * - Sin JavaScript, un <noscript> lo oculta para no bloquear la página.
 */
const SplashInit = () => {
  const hydrated = useHydrated()
  // Solo se muestra si este layout se montó durante la hidratación (carga
  // completa). Si se monta por una navegación del cliente, nunca aparece.
  const [shownOnLoad] = useState(() => !hydrated)
  const [removed, setRemoved] = useState(false)
  const handleFaded = useCallback(() => setRemoved(true), [])

  return (
    <>
      <Outlet />
      {shownOnLoad && !removed && (
        <div
          data-app-splash
          aria-hidden={hydrated}
          className={`fixed inset-0 z-50 transition-opacity duration-300 ${
            hydrated ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
          onTransitionEnd={handleFaded}
        >
          <SplashModule />
          <noscript>
            <style>{'[data-app-splash]{display:none!important}'}</style>
          </noscript>
        </div>
      )}
    </>
  )
}

export default SplashInit
