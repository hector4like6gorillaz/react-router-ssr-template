import { Outlet } from 'react-router'
import { redirectIfAuthenticatedMiddleware } from '~/shared/auth/auth.middleware.server'

import type { Route } from './+types/hideOnAutenticated'

// Si ya hay sesión, las rutas de invitado (login) redirigen al dashboard.
export const middleware: Route.MiddlewareFunction[] = [
  redirectIfAuthenticatedMiddleware,
]

export const loader = () => null

const HideOnAutenticated = () => <Outlet />

export default HideOnAutenticated
