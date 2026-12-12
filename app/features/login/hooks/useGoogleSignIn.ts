import { useEffect, useRef, useState } from 'react'

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'

let gsiPromise: Promise<void> | null = null

/**
 * Carga el script oficial de Google Identity Services una sola vez y solo
 * cuando se llama (es decir, solo si Google está habilitado).
 * Si se agrega una CSP, ver README (script-src/frame-src/connect-src
 * https://accounts.google.com/gsi/ y nonce en este <script>).
 */
const loadGsiScript = (): Promise<void> => {
  if (window.google?.accounts?.id) return Promise.resolve()
  if (gsiPromise) return gsiPromise

  gsiPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = GSI_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => {
      gsiPromise = null
      script.remove()
      reject(new Error('No se pudo cargar Google Identity Services'))
    }
    document.head.appendChild(script)
  })

  return gsiPromise
}

/**
 * Renderiza el botón oficial de Google en el contenedor devuelto y llama a
 * `onCredential` con el ID token (JWT) cuando el usuario inicia sesión.
 * El ID token se envía a la action de /login; quien lo verifica es el backend.
 */
const useGoogleSignIn = ({
  clientId,
  onCredential,
}: {
  clientId: string | null
  onCredential: (idToken: string) => void
}) => {
  const buttonRef = useRef<HTMLDivElement>(null)
  const callbackRef = useRef(onCredential)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    callbackRef.current = onCredential
  }, [onCredential])

  useEffect(() => {
    if (!clientId) return

    let cancelled = false

    loadGsiScript()
      .then(() => {
        const container = buttonRef.current
        const gsi = window.google?.accounts.id
        if (cancelled || !container || !gsi) return

        gsi.initialize({
          client_id: clientId,
          callback: (response) => callbackRef.current(response.credential),
          ux_mode: 'popup',
          auto_select: false,
          cancel_on_tap_outside: true,
          context: 'signin',
          use_fedcm_for_button: true,
        })

        gsi.renderButton(container, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'pill',
          logo_alignment: 'center',
          width: 320,
          locale: 'es',
        })
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message)
      })

    return () => {
      cancelled = true
    }
  }, [clientId])

  return { buttonRef, error }
}

export default useGoogleSignIn
