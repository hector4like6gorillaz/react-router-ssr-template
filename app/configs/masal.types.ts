import type { PublicLoginConfig } from '~/shared/auth/auth.types'

/** Configuración pública de MSAL que entrega el loader de /login. */
export type MsalClientConfig = NonNullable<PublicLoginConfig['microsoft']>
