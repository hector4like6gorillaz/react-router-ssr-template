# CLAUDE.md

Template frontend: **React Router 8 (modo framework, SSR)** + servidor Express propio (`server/`), patrón **BFF**: los tokens del backend (NestJS) viven en una cookie httpOnly firmada; el navegador llama a `/api/*` y `app/routes/api.$.ts` reenvía al backend con `Authorization: Bearer`. Datos del servidor con **TanStack Query** + axios; estado de UI con **Redux Toolkit** (en memoria, persistencia opt-in); UI con **antd 6** + **Tailwind 4**. Todo el código y los textos están en español.

## Comandos

```bash
npm run dev          # react-router dev (puerto 5173); variantes dev:dev | dev:qa | dev:localdev ...
npm run typecheck    # react-router typegen && tsc --noEmit
npm run lint         # eslint . (STRICT_LINT=true npm run lint para el modo estricto)
npm run format       # prettier --write . (format:check solo comprueba)
npm run build        # typegen + tsc + eslint + react-router build
npm start            # node server/server.js (producción, tras el build)
```

Antes de dar algo por terminado: `npm run typecheck`, `npm run lint` (0 errores; hay algunos warnings conocidos de `react-perf`) y `npm run format:check`.

## Mapa de carpetas

```
app/
  root.tsx             Layout, loader raíz (/me + window.ENV), providers (antd, Redux, Query, toasts)
  routes.ts            Registro de rutas (routeFiles + RouteConfig)
  routes/              Módulos de ruta: meta, loader, action, middleware. Delgados: renderizan un <X>Module
  features/<feature>/  Dominio: api/ hooks/ pages/ components/ interfaces/
                       (hoy: login, splash, close-session, 404, y home/dashboard vacías)
  interfaces/          Tipos globales: IBaseApi<T>, IPagination<T>, IApiErrorResponse, IUserInfo
  shared/auth/         Sesión, middleware y backendFetch (*.server.ts = solo servidor)
  shared/http/axios.ts Instancias SERVICE / SERVICE_FORMDATA (baseURL '/api')
  shared/routes/       mapRoutes (paths centralizados)
  shared/components/   Componentes genéricos (ModalCustom, menú lateral, top bar)
  shared/utils/        notifyToast, getEnv, utilidades de texto
  store/               Redux: makeStore, slices en reducers/, persist.config.ts
  styles/              Tailwind 4 + tokens @theme (theme.*.css), overrides de antd (global.css),
                       theme.ts (colorPrimary de antd leído de --color-primary)
  configs/             MSAL (carga diferida)
server/                Express de producción (estáticos, proxy de confianza)
```

## Reglas de oro

1. **Nunca tokens en el cliente**: ni en Redux, ni en `localStorage`/`sessionStorage`, ni en `window.ENV`, ni en respuestas de loaders. Solo en la cookie de sesión (`app/shared/auth/session.server.ts`).
2. **Todo endpoint del backend pasa por el BFF**: en el cliente, axios `SERVICE` contra `/api/*` (rutas `/v1/...`); en loaders/actions, `backendFetch(context, '/v1/...')`. Nunca llames a `API_BASE_URL` desde el navegador ni agregues `Authorization` a mano.
3. **Los `*.server.ts` son solo servidor**: impórtalos únicamente desde módulos de ruta (`loader`, `action`, `middleware`) o desde otros `*.server.ts`; nunca desde `features/*/hooks`, `pages`, `components` ni `shared/components`.
4. **Datos del servidor en TanStack Query (o loader), no en Redux.** Redux es para UI y el snapshot del usuario.
5. **Dependencias**: no agregues paquetes sin justificarlo. `.npmrc` está endurecido (`ignore-scripts`, `min-release-age=14`, `save-exact`, `allow-git=none`): no lo relajes ni lo saltes con flags; versiones exactas.
6. **Variables de entorno**: secretos solo en el servidor. Un valor público nuevo se agrega a `EnvConfig` (`app/types/window.d.ts`) y al objeto `env` del loader raíz; se lee con `getEnv()`.
7. Formato Prettier: **sin `;`, comillas simples**. Imports internos con `~/` (alias de `app/`); dentro de la misma feature, relativos (`../api/...`).

## Reglas detalladas (`.claude/rules/`)

- `api-tanstack-query.md`: service → query/mutation → hook → página, query keys, errores y toasts.
- `features-structure.md`: cómo crear una feature nueva paso a paso, nombres de archivos.
- `routing-and-auth.md`: rutas públicas/privadas, menú, loaders/actions, BFF, `AUTH_LOGIN_MODE`.
- `state-redux.md`: qué va en Redux, slices, persistencia opt-in.
- `ui-styles.md`: antd vs Tailwind vs CSS de tema, toasts.

Más contexto en `README.md` (arquitectura, auth, variables de entorno).
