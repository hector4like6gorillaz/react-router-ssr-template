import { Outlet } from 'react-router'
import { requireAuthMiddleware } from '~/shared/auth/auth.middleware.server'
import { getSessionUser } from '~/shared/auth/session.server'

import type { Route } from './+types/PrivateRoute'

// Corre en el servidor antes de cualquier loader/action de las rutas hijas.
export const middleware: Route.MiddlewareFunction[] = [requireAuthMiddleware]

// El loader garantiza que las navegaciones del cliente hacia rutas privadas
// pasen por el servidor (y por tanto por el middleware).
export const loader = ({ context }: Route.LoaderArgs) => ({
  user: getSessionUser(context),
})

const PrivateRoute = () => <Outlet />

export default PrivateRoute
