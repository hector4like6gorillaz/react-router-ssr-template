/**
 * ============================================================
 * CONFIGURACIÓN CENTRAL DEL CONTRATO DE AUTH CON EL BACKEND
 * ============================================================
 *
 * Único lugar donde se definen las rutas y la forma de las
 * respuestas de autenticación del backend (NestJS). Si el
 * backend cambia, solo se ajusta este archivo.
 *
 * SUPOSICIONES ACTUALES (alinear con el backend):
 *
 *  POST {API_BASE_URL}/v1/auth/login       (correo + contraseña)
 *       body: { email, password }
 *       resp: { data: { accessToken, refreshToken } }
 *
 *  POST {API_BASE_URL}/v1/auth/google      (ID token de Google Identity Services)
 *       body: { idToken }
 *       resp: { data: { accessToken, refreshToken } }
 *
 *  POST {API_BASE_URL}/v1/auth/microsoft   (ID token de Entra ID vía MSAL)
 *       body: { idToken }
 *       resp: { data: { accessToken, refreshToken } }
 *
 *  POST {API_BASE_URL}/v1/auth/refresh
 *       body: { refreshToken }
 *       resp: { data: { accessToken, refreshToken } }   (rotación:
 *             cada refresh devuelve un refresh token NUEVO)
 *
 *  POST {API_BASE_URL}/v1/auth/logout
 *       headers: Authorization: Bearer <accessToken>
 *       body: { refreshToken }
 *
 *  GET  {API_BASE_URL}/v1/auth/me
 *       headers: Authorization: Bearer <accessToken>
 *       resp: { data: IUserInfo }
 *
 * Los parsers aceptan además variantes comunes (sin envoltorio
 * `data`, snake_case `access_token`/`refresh_token`, o el campo
 * legado `token`) para tolerar el contrato mientras se define.
 * ============================================================
 */

import type { IUserInfo } from '~/features/splash/splash.interfaces'
import type { AuthProvider } from './auth.types'

export const authEndpoints = {
  login: '/v1/auth/login',
  google: '/v1/auth/google',
  microsoft: '/v1/auth/microsoft',
  refresh: '/v1/auth/refresh',
  logout: '/v1/auth/logout',
  me: '/v1/auth/me',
} as const

export interface AuthTokens {
  accessToken: string
  /** Puede faltar si el backend todavía no emite refresh tokens. */
  refreshToken?: string
}

type JsonRecord = Record<string, unknown>

const isRecord = (value: unknown): value is JsonRecord =>
  typeof value === 'object' && value !== null

/** Quita el envoltorio estándar `{ code, success, message, data }` si existe. */
const unwrap = (body: unknown): unknown =>
  isRecord(body) && 'data' in body ? body.data : body

const pickString = (obj: JsonRecord, keys: string[]): string | undefined => {
  for (const key of keys) {
    const value = obj[key]
    if (typeof value === 'string' && value.length > 0) return value
  }
  return undefined
}

/** Credenciales que llegan desde la action de /login, según proveedor. */
export type LoginCredentials =
  | { provider: 'password'; email: string; password: string }
  | { provider: 'google'; idToken: string }
  | { provider: 'microsoft'; idToken: string }

/** Endpoint y cuerpo que se envían al backend para cada proveedor. */
export const buildLoginRequest = (
  credentials: LoginCredentials,
): { path: string; body: unknown } => {
  switch (credentials.provider) {
    case 'password':
      return {
        path: authEndpoints.login,
        body: { email: credentials.email, password: credentials.password },
      }
    case 'google':
      return {
        path: authEndpoints.google,
        body: { idToken: credentials.idToken },
      }
    case 'microsoft':
      return {
        path: authEndpoints.microsoft,
        body: { idToken: credentials.idToken },
      }
  }
}

export type { AuthProvider }

/** Cuerpo que se envía al endpoint de refresh. */
export const buildRefreshBody = (refreshToken: string) => ({ refreshToken })

/** Cuerpo que se envía al endpoint de logout. */
export const buildLogoutBody = (refreshToken?: string) =>
  refreshToken ? { refreshToken } : {}

/** Extrae los tokens de la respuesta de login/refresh. */
export const parseTokensResponse = (body: unknown): AuthTokens | null => {
  const payload = unwrap(body)
  if (!isRecord(payload)) return null

  const accessToken = pickString(payload, [
    'accessToken',
    'access_token',
    'token',
  ])
  if (!accessToken) return null

  const refreshToken = pickString(payload, ['refreshToken', 'refresh_token'])

  return { accessToken, refreshToken }
}

/** Extrae el usuario de la respuesta de /me. */
export const parseMeResponse = (body: unknown): IUserInfo | null => {
  const payload = unwrap(body)
  return isRecord(payload) ? (payload as unknown as IUserInfo) : null
}

/** URL base del backend; solo se usa en el servidor. */
export const getApiBaseUrl = (): string => {
  let url = process.env.API_BASE_URL || 'http://localhost:8080'
  while (url.endsWith('/')) url = url.slice(0, -1)
  return url
}

/** Timeout de las llamadas servidor → backend. */
export const BACKEND_TIMEOUT_MS = 15_000
