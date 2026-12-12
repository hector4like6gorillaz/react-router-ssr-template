import { PublicClientApplication } from '@azure/msal-browser'
import type { MsalClientConfig } from './masal.types'

/**
 * Este módulo solo se carga con import() dinámico desde useLogin y
 * únicamente si Microsoft está habilitado (AUTH_LOGIN_MODE), así que
 * @azure/msal-browser no entra en el bundle cuando no se usa.
 */

let msalInstance: PublicClientApplication | undefined

export const getMsalInstance = async (
  config: MsalClientConfig,
): Promise<PublicClientApplication> => {
  if (typeof window === 'undefined') {
    throw new Error('MSAL no puede instanciarse en el servidor')
  }

  if (msalInstance) {
    return msalInstance
  }

  msalInstance = new PublicClientApplication({
    auth: {
      clientId: config.clientId,
      redirectUri: config.redirectUri,
      authority: config.authority,
    },

    // MSAL solo se usa para obtener el idToken de Azure (popup); tras el
    // intercambio en el servidor se limpia su caché (ver useLogin).
    cache: {
      cacheLocation: 'sessionStorage',
    },
  })

  await msalInstance.initialize()

  return msalInstance
}
