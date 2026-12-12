import {
  createContext,
  createCookieSessionStorage,
  type MiddlewareFunction,
  type RouterContextProvider,
  type Session,
  type SessionStorage,
} from 'react-router'
import type { IUserInfo } from '~/interfaces/user.interface'
import type { AuthTokens } from './auth.config.server'
import { getSessionCookieSecure, getSessionSecrets } from './auth.env.server'

/**
 * ============================================================
 * SESIÓN EN COOKIE (httpOnly, firmada)
 * ============================================================
 *
 * Los tokens del backend (access + refresh) viven SOLO en esta
 * cookie: httpOnly (el JS del navegador no la puede leer),
 * secure en producción, sameSite=lax y firmada con SESSION_SECRET.
 *
 * Nota: la cookie está FIRMADA, no cifrada. Quien tenga acceso
 * al valor crudo de la cookie (p. ej. el propio usuario desde
 * las devtools) puede leer los tokens; lo que no puede es
 * alterarlos. Es el mismo modelo que un Bearer en memoria del
 * servidor y protege contra XSS, que es el objetivo.
 * ============================================================
 */

export interface SessionData {
  accessToken: string
  refreshToken?: string
  user: IUserInfo
}

const DEFAULT_MAX_AGE_SECONDS = 60 * 60 * 24 * 7 // 7 días

let storage: SessionStorage<SessionData> | null = null

/** Duración de la sesión; debe coincidir con la vida del refresh token. */
export const getSessionMaxAge = (): number => {
  const value = Number(process.env.SESSION_MAX_AGE_SECONDS)
  return Number.isFinite(value) && value > 0 ? value : DEFAULT_MAX_AGE_SECONDS
}

/**
 * Se crea de forma perezosa para que un SESSION_SECRET faltante
 * falle con un error claro en la primera petición y no al
 * importar el módulo (p. ej. durante el build).
 */
export const getSessionStorage = (): SessionStorage<SessionData> => {
  if (storage) return storage

  storage = createCookieSessionStorage<SessionData>({
    cookie: {
      name: '__session',
      httpOnly: true,
      // SESSION_COOKIE_SECURE (auto = solo en producción). Ver auth.env.server.ts.
      secure: getSessionCookieSecure(),
      sameSite: 'lax',
      path: '/',
      maxAge: getSessionMaxAge(),
      // Admite rotación: el primero firma, el resto solo verifica.
      secrets: getSessionSecrets(),
    },
  })

  return storage
}

/* ============================================================
 * CONTEXTO POR PETICIÓN (middleware de React Router)
 * ============================================================
 *
 * El middleware raíz lee la sesión una vez por petición, la deja
 * en el contexto y, al volver la respuesta, agrega el Set-Cookie
 * si alguien la modificó (login, refresh de tokens) o la
 * destruyó (logout, refresh fallido). Así los loaders/actions no
 * tienen que acordarse de hacer commitSession().
 * ============================================================ */

export interface SessionHandle {
  session: Session<SessionData>
  /** Marca la sesión como modificada para que se reenvíe la cookie. */
  dirty: boolean
  /** Marca la sesión para borrarse en la respuesta. */
  destroyed: boolean
  /** Validación de /me memorizada por petición (ver ensureFreshUser). */
  userCheck?: Promise<IUserInfo | null>
}

export const sessionContext = createContext<SessionHandle | null>(null)

export const getSessionHandle = (
  context: Readonly<RouterContextProvider>,
): SessionHandle => {
  const handle = context.get(sessionContext)
  if (!handle) {
    throw new Error(
      '[session] sessionMiddleware no está registrado en app/root.tsx',
    )
  }
  return handle
}

export const getSessionUser = (
  context: Readonly<RouterContextProvider>,
): IUserInfo | null => {
  const { session, destroyed } = getSessionHandle(context)
  if (destroyed || !session.get('accessToken')) return null
  return session.get('user') ?? null
}

export const startSession = (
  handle: SessionHandle,
  tokens: AuthTokens,
  user: IUserInfo,
) => {
  handle.session.set('accessToken', tokens.accessToken)
  if (tokens.refreshToken)
    handle.session.set('refreshToken', tokens.refreshToken)
  else handle.session.unset('refreshToken')
  handle.session.set('user', user)
  handle.dirty = true
  handle.destroyed = false
}

export const updateTokens = (handle: SessionHandle, tokens: AuthTokens) => {
  handle.session.set('accessToken', tokens.accessToken)
  // Con rotación el backend devuelve un refresh nuevo; si no lo manda, se conserva el actual.
  if (tokens.refreshToken)
    handle.session.set('refreshToken', tokens.refreshToken)
  handle.dirty = true
}

export const markSessionDestroyed = (handle: SessionHandle) => {
  handle.destroyed = true
}

/** Agrega un Set-Cookie aunque los headers de la respuesta sean inmutables. */
const appendSetCookie = (response: Response, cookie: string): Response => {
  try {
    response.headers.append('Set-Cookie', cookie)
    return response
  } catch {
    const copy = new Response(response.body, response)
    copy.headers.append('Set-Cookie', cookie)
    return copy
  }
}

export const sessionMiddleware: MiddlewareFunction<Response> = async (
  { request, context },
  next,
) => {
  const sessionStorage = getSessionStorage()
  const session = await sessionStorage.getSession(request.headers.get('Cookie'))

  const handle: SessionHandle = { session, dirty: false, destroyed: false }
  context.set(sessionContext, handle)

  const response = await next()

  if (handle.destroyed) {
    return appendSetCookie(
      response,
      await sessionStorage.destroySession(session),
    )
  }

  if (handle.dirty) {
    return appendSetCookie(
      response,
      await sessionStorage.commitSession(session),
    )
  }

  return response
}
