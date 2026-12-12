/**
 * Tipos de auth compartidos entre servidor y cliente.
 * Este archivo NO debe contener secretos ni lógica de servidor.
 */

export const AUTH_PROVIDERS = ['password', 'google', 'microsoft'] as const

export type AuthProvider = (typeof AUTH_PROVIDERS)[number]

export const isAuthProvider = (value: unknown): value is AuthProvider =>
  typeof value === 'string' &&
  (AUTH_PROVIDERS as readonly string[]).includes(value)

/** Configuración pública que el loader de /login entrega a la UI. */
export interface PublicLoginConfig {
  mode: number
  providers: AuthProvider[]
  /** Client ID de OAuth de Google (público por diseño). */
  google: { clientId: string } | null
  /** Configuración pública de MSAL (no incluye secretos). */
  microsoft: {
    clientId: string
    authority: string
    redirectUri: string
  } | null
}

/** Datos que devuelve la action de /login cuando falla (el éxito es un redirect). */
export interface LoginActionData {
  error?: string
  /** Para repintar el correo en el formulario tras un error. */
  email?: string
}
