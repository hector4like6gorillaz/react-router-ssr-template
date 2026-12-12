import { type RouteConfig, index, route } from '@react-router/dev/routes'
import { mapRoutes } from './shared/routes/routesMap'

export const routeFiles = {
  index: 'routes/_index.tsx',
  closeSession: 'routes/close-session.tsx',
  home: 'routes/home.tsx',
  workspace: 'routes/workspace.tsx',
  splash: 'routes/SplashInit.tsx',
  hideAuth: 'routes/hideOnAutenticated.tsx',
  private: 'routes/PrivateRoute.tsx',
  layout: 'routes/MainLayout.tsx',
  dashboard: 'routes/dashboard.tsx',
  login: 'routes/login.tsx',
  api: 'routes/api.$.ts',
  msalRedirect: 'routes/auth-redirect.tsx',
  notFound: 'routes/404.tsx',
} as const

export default [
  index(routeFiles.index),
  // BFF: proxy autenticado hacia el backend (ver app/routes/api.$.ts)
  route('api/*', routeFiles.api),
  // Página puente de MSAL v5 para el popup de Azure (redirectUri)
  route(mapRoutes.msalRedirect, routeFiles.msalRedirect),
  route(mapRoutes.closeSession, routeFiles.closeSession),
  route(mapRoutes.home, routeFiles.home),
  route(mapRoutes.workspace, routeFiles.workspace),
  route('', routeFiles.splash, [
    route('', routeFiles.hideAuth, [route(mapRoutes.login, routeFiles.login)]),
    route('', routeFiles.private, [
      route('', routeFiles.layout, [
        route(mapRoutes.dashboard, routeFiles.dashboard),
      ]),
    ]),
  ]),

  route('*', routeFiles.notFound),
] satisfies RouteConfig
