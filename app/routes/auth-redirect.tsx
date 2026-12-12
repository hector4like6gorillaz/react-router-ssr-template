import { useEffect } from 'react'

/**
 * Página puente de MSAL v5 (redirectUri del popup de Azure).
 *
 * Desde msal-browser v5 el popup ya no se lee desde la ventana
 * principal: la página de redirect debe llamar a
 * broadcastResponseToMainFrame() para enviarle la respuesta.
 * Requisitos: mismo origen, sin header COOP y sin caché.
 * La URL debe estar registrada como Redirect URI (SPA) en Entra ID.
 */
export const headers = () => ({ 'Cache-Control': 'no-store' })

export function meta() {
  return [{ title: 'Autenticando…' }]
}

export default function AuthRedirect() {
  useEffect(() => {
    import('@azure/msal-browser/redirect-bridge')
      .then(({ broadcastResponseToMainFrame }) =>
        broadcastResponseToMainFrame(),
      )
      .catch((error) => console.error('[msal] redirect bridge', error))
  }, [])

  return null
}
