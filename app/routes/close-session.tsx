import { redirect } from 'react-router'
import CloseSessionModule from '~/features/close-session/pages/CloseSessionModule'
import { logout } from '~/shared/auth/backend.server'
import { mapRoutes } from '~/shared/routes/routesMap'

import type { Route } from './+types/close-session'

export function meta() {
  return [
    { title: 'Cerrando sesión' },
    { name: 'Cerrando sesion', content: 'Se esta cerrando tu sesión' },
  ]
}

/**
 * Logout: solo por POST (un GET no debe cambiar estado). Revoca el refresh
 * token en el backend (best effort) y borra la cookie de sesión; después
 * muestra esta misma página de despedida, que redirige a /login.
 */
export async function action({ context }: Route.ActionArgs) {
  await logout(context)
  return redirect(mapRoutes.closeSession)
}

export default function CloseSession() {
  return <CloseSessionModule />
}
