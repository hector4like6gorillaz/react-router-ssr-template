import { redirect, type RouterContextProvider } from 'react-router'
import { mapRoutes } from '~/shared/routes/routesMap'
import {
  BACKEND_TIMEOUT_MS,
  authEndpoints,
  buildLoginRequest,
  buildLogoutBody,
  buildRefreshBody,
  getApiBaseUrl,
  parseMeResponse,
  parseTokensResponse,
  type AuthTokens,
  type LoginCredentials,
} from './auth.config.server'
import type { IUserInfo } from '~/interfaces/user.interface'
import { getClientIp } from './client-ip.server'
import {
  getSessionHandle,
  markSessionDestroyed,
  startSession,
  updateTokens,
  type SessionHandle,
} from './session.server'

/**
 * ============================================================
 * PUNTO ÚNICO DE LLAMADAS SERVIDOR → BACKEND (patrón BFF)
 * ============================================================
 *
 * backendFetch():
 *   1. Agrega `Authorization: Bearer <accessToken>` desde la sesión.
 *   2. Si el backend responde 401 y hay refresh token, intenta
 *      UN refresh, actualiza la cookie (vía el middleware de
 *      sesión) y reintenta la petición UNA vez.
 *   3. Si el refresh falla (o el reintento vuelve a dar 401),
 *      destruye la sesión y:
 *        - onUnauthorized: 'redirect' (por defecto) → lanza un
 *          redirect a /login (para loaders/actions de páginas).
 *        - onUnauthorized: 'return' → devuelve la respuesta 401
 *          (para el proxy /api/*, que responde a XHR/fetch).
 * ============================================================
 */

type Context = Readonly<RouterContextProvider>

export interface BackendFetchOptions extends Omit<RequestInit, 'body'> {
  /** Debe poder reenviarse en el reintento: string, ArrayBuffer, Blob, FormData, URLSearchParams… (no streams). */
  body?: BodyInit | null
  /** Objeto que se serializa como JSON (atajo de body + Content-Type). */
  json?: unknown
  /**
   * true (defecto) → exige sesión y agrega Authorization.
   * 'optional'     → agrega Authorization solo si hay sesión (endpoints públicos).
   * false          → nunca agrega Authorization.
   */
  auth?: boolean | 'optional'
  onUnauthorized?: 'redirect' | 'return'
  /** Señal adicional para abortar (p. ej. request.signal del navegador). */
  signal?: AbortSignal
}

export const buildBackendUrl = (path: string) => {
  const normalizedPath = path.startsWith('/') ? path : '/' + path
  return `${getApiBaseUrl()}${normalizedPath}`
}

const withTimeout = (signal?: AbortSignal | null) => {
  const timeout = AbortSignal.timeout(BACKEND_TIMEOUT_MS)
  return signal ? AbortSignal.any([signal, timeout]) : timeout
}

/**
 * Petición cruda al backend. `clientIp` es la IP real del navegador
 * (calculada por Express con TRUST_PROXY, ver client-ip.server.ts) y se
 * envía como X-Forwarded-For para que el rate limit del backend sea por
 * usuario. El X-Forwarded-For del navegador nunca se reenvía.
 */
const rawFetch = (
  path: string,
  init: BackendFetchOptions,
  accessToken: string | undefined,
  clientIp: string | null,
): Promise<Response> => {
  const { json, signal } = init
  const headers = new Headers(init.headers)

  let body = init.body
  if (json !== undefined) {
    body = JSON.stringify(json)
    headers.set('Content-Type', 'application/json')
  }
  if (!headers.has('Accept')) headers.set('Accept', 'application/json')
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)
  headers.delete('X-Forwarded-For')
  if (clientIp) headers.set('X-Forwarded-For', clientIp)

  return fetch(buildBackendUrl(path), {
    method: init.method ?? 'GET',
    headers,
    body,
    redirect: 'manual',
    signal: withTimeout(signal),
  })
}

const readJson = async (response: Response): Promise<unknown> => {
  try {
    return await response.json()
  } catch {
    return null
  }
}

/* ============================================================
 * REFRESH CON DEDUPLICACIÓN
 * ============================================================
 *
 * Con rotación de refresh tokens, si varias peticiones paralelas
 * del mismo navegador reciben 401 a la vez y cada una intentara
 * su propio refresh con el MISMO refresh token, solo la primera
 * funcionaría (y el backend podría interpretar las demás como
 * reutilización y revocar la familia). Por eso se comparte la
 * promesa por refresh token durante unos segundos.
 *
 * Limitación: es por proceso. Con varias instancias (Cloud Run
 * escalado) dos peticiones simultáneas podrían caer en
 * instancias distintas; el backend debería tolerar un pequeño
 * periodo de gracia para el refresh token anterior.
 * ============================================================ */

const REFRESH_DEDUP_MS = 10_000

const inflightRefresh = new Map<string, Promise<AuthTokens | null>>()

const refreshTokens = (
  refreshToken: string,
  clientIp: string | null,
): Promise<AuthTokens | null> => {
  const existing = inflightRefresh.get(refreshToken)
  if (existing) return existing

  const promise = rawFetch(
    authEndpoints.refresh,
    { method: 'POST', json: buildRefreshBody(refreshToken) },
    undefined,
    clientIp,
  )
    .then(async (response) =>
      response.ok ? parseTokensResponse(await readJson(response)) : null,
    )
    .catch((error) => {
      console.error('[auth] Error refrescando tokens', error)
      return null
    })

  inflightRefresh.set(refreshToken, promise)
  setTimeout(() => inflightRefresh.delete(refreshToken), REFRESH_DEDUP_MS)

  return promise
}

const unauthorized = (
  handle: SessionHandle,
  mode: 'redirect' | 'return',
  response?: Response,
): Response => {
  markSessionDestroyed(handle)
  if (mode === 'redirect') throw redirect(mapRoutes.login)
  return (
    response ??
    Response.json(
      {
        statusCode: 401,
        message: 'Sesión no válida o expirada',
        error: 'Unauthorized',
      },
      { status: 401 },
    )
  )
}

export const backendFetch = async (
  context: Context,
  path: string,
  init: BackendFetchOptions = {},
): Promise<Response> => {
  const { auth = true, onUnauthorized = 'redirect' } = init

  const clientIp = getClientIp(context)

  if (!auth) return rawFetch(path, init, undefined, clientIp)

  const handle = getSessionHandle(context)
  const accessToken = handle.destroyed
    ? undefined
    : handle.session.get('accessToken')

  if (!accessToken) {
    if (auth === 'optional') return rawFetch(path, init, undefined, clientIp)
    return unauthorized(handle, onUnauthorized)
  }

  const response = await rawFetch(path, init, accessToken, clientIp)
  if (response.status !== 401) return response

  const refreshToken = handle.session.get('refreshToken')
  if (!refreshToken) return unauthorized(handle, onUnauthorized, response)

  const tokens = await refreshTokens(refreshToken, clientIp)
  if (!tokens) return unauthorized(handle, onUnauthorized, response)

  updateTokens(handle, tokens)

  const retry = await rawFetch(path, init, tokens.accessToken, clientIp)
  if (retry.status === 401) return unauthorized(handle, onUnauthorized, retry)

  return retry
}

/* ============================================================
 * LOGIN / LOGOUT
 * ============================================================ */

export class LoginError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

const backendMessage = (body: unknown): string | undefined =>
  typeof body === 'object' &&
  body !== null &&
  'message' in body &&
  typeof body.message === 'string'
    ? body.message
    : undefined

/**
 * Intercambia las credenciales (correo+contraseña o ID token de
 * Google/Microsoft) por los tokens del backend, obtiene el usuario y
 * guarda todo en la sesión (cookie). La verificación del ID token la
 * hace el backend (firma, audiencia, emisor, expiración).
 */
export const loginWithCredentials = async (
  context: Context,
  credentials: LoginCredentials,
) => {
  const { path, body } = buildLoginRequest(credentials)
  const clientIp = getClientIp(context)
  const loginResponse = await rawFetch(
    path,
    { method: 'POST', json: body },
    undefined,
    clientIp,
  )
  const loginBody = await readJson(loginResponse)

  if (!loginResponse.ok) {
    throw new LoginError(
      backendMessage(loginBody) ?? 'No se pudo iniciar sesión.',
      // 5xx del backend → 502 hacia el navegador; 4xx se respeta.
      loginResponse.status >= 500 ? 502 : loginResponse.status,
    )
  }

  const tokens = parseTokensResponse(loginBody)
  if (!tokens) {
    throw new LoginError('Respuesta de login inesperada del backend.', 502)
  }

  const meResponse = await rawFetch(
    authEndpoints.me,
    { method: 'GET' },
    tokens.accessToken,
    clientIp,
  )
  const user = meResponse.ok
    ? parseMeResponse(await readJson(meResponse))
    : null

  if (!user) {
    throw new LoginError('No se pudo obtener la información del usuario.', 502)
  }

  startSession(getSessionHandle(context), tokens, user)

  return user
}

/** Revoca el refresh token en el backend (best effort) y destruye la sesión. */
export const logout = async (context: Context) => {
  const handle = getSessionHandle(context)
  const accessToken = handle.session.get('accessToken')
  const refreshToken = handle.session.get('refreshToken')

  if (accessToken || refreshToken) {
    try {
      await rawFetch(
        authEndpoints.logout,
        { method: 'POST', json: buildLogoutBody(refreshToken) },
        accessToken,
        getClientIp(context),
      )
    } catch (error) {
      console.error('[auth] Error notificando logout al backend', error)
    }
  }

  markSessionDestroyed(handle)
}

/* ============================================================
 * VALIDACIÓN DEL USUARIO (/me)
 * ============================================================
 *
 * Confirma contra el backend que la sesión sigue viva y trae el
 * usuario actualizado. Se memoriza por petición, así que el
 * middleware de rutas privadas y el loader raíz comparten UNA sola
 * llamada a /me por request.
 *
 * - 200 → actualiza el usuario en la sesión (si cambió) y lo devuelve.
 * - 401 (tras intentar refresh) → la sesión queda destruida → null.
 * - Error de red / 5xx → se conserva el usuario de la cookie (no se
 *   cierra la sesión porque el backend esté caído).
 * ============================================================ */

export const ensureFreshUser = (
  context: Context,
): Promise<IUserInfo | null> => {
  const handle = getSessionHandle(context)
  if (handle.userCheck) return handle.userCheck

  const check = async (): Promise<IUserInfo | null> => {
    const { session } = handle
    if (handle.destroyed || !session.get('accessToken')) return null

    const cached = session.get('user') ?? null

    try {
      const response = await backendFetch(context, authEndpoints.me, {
        onUnauthorized: 'return',
      })

      if (response.status === 401 || handle.destroyed) return null

      if (!response.ok) {
        console.warn(
          `[auth] /me respondió ${response.status}; se usa el usuario de la cookie`,
        )
        return cached
      }

      const user = parseMeResponse(await readJson(response))
      if (!user) return cached

      if (JSON.stringify(user) !== JSON.stringify(cached)) {
        session.set('user', user)
        handle.dirty = true
      }
      return user
    } catch (error) {
      console.warn(
        '[auth] /me no disponible; se usa el usuario de la cookie',
        error,
      )
      return cached
    }
  }

  handle.userCheck = check()
  return handle.userCheck
}
