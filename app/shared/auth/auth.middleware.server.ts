import { redirect, type MiddlewareFunction } from 'react-router'
import { mapRoutes } from '~/shared/routes/routesMap'
import { ensureFreshUser } from './backend.server'
import { getSessionHandle, markSessionDestroyed } from './session.server'

/**
 * Protege las rutas privadas: corre ANTES que cualquier loader/action
 * hijo (a diferencia de un loader padre, que corre en paralelo).
 *
 * 1. Sin tokens en la cookie → /login.
 * 2. Con tokens → confirma la sesión con /me (con refresh automático).
 *    Si el backend la rechaza, la cookie se borra y → /login.
 *    La llamada a /me se comparte con el loader raíz (memo por petición).
 */
export const requireAuthMiddleware: MiddlewareFunction<Response> = async ({
  context,
}) => {
  const handle = getSessionHandle(context)
  const { session } = handle

  if (!session.get('accessToken') || !session.get('user')) {
    // Si había restos de una sesión incompleta, se limpian.
    if (session.data && Object.keys(session.data).length > 0) {
      markSessionDestroyed(handle)
    }
    throw redirect(mapRoutes.login)
  }

  const user = await ensureFreshUser(context)
  if (!user) throw redirect(mapRoutes.login)
}

/** Para rutas públicas de invitado (login): si ya hay sesión, fuera. */
export const redirectIfAuthenticatedMiddleware: MiddlewareFunction<
  Response
> = ({ context }) => {
  const { session } = getSessionHandle(context)

  if (session.get('accessToken') && session.get('user')) {
    throw redirect(mapRoutes.dashboard)
  }
}
