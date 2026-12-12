---
paths:
  - 'app/routes.ts'
  - 'app/routes/**/*.{ts,tsx}'
  - 'app/root.tsx'
  - 'app/shared/routes/**/*.ts'
  - 'app/shared/auth/**/*.ts'
  - 'app/shared/components/menu-lateral/**/*.tsx'
  - 'app/shared/components/top-statusbar/**/*.tsx'
  - 'app/features/login/**/*.{ts,tsx}'
  - 'app/configs/**/*.ts'
  - 'server/**/*.js'
---

# Rutas, auth y BFF

## Registro de rutas (`app/routes.ts`)

Las rutas se declaran a mano con `RouteConfig` (no hay file-based routing automático). Para una ruta nueva se tocan **tres** sitios:

1. `app/shared/routes/routesMap.ts`: el path en `mapRoutes` (nunca escribas paths a mano en `navigate`, `<Form action>` o redirects; usa `mapRoutes.x`).
2. `routeFiles` en `app/routes.ts`: la clave y el archivo `routes/<nombre>.tsx`.
3. El `route(mapRoutes.x, routeFiles.x)` en la rama que corresponda:

```ts
route('', routeFiles.splash, [
  // Invitado: si ya hay sesión, redirige a /dashboard
  route('', routeFiles.hideAuth, [route(mapRoutes.login, routeFiles.login)]),
  // Privada: middleware de sesión + layout con menú lateral y barra superior
  route('', routeFiles.private, [
    route('', routeFiles.layout, [
      route(mapRoutes.home, routeFiles.home),
      route(mapRoutes.dashboard, routeFiles.dashboard),
      route(mapRoutes.users, routeFiles.users), // ← nueva ruta privada
    ]),
  ]),
]),
```

- **Privada** (lo normal en una página de la app): dentro de `routeFiles.layout`. `PrivateRoute.tsx` aplica `requireAuthMiddleware` (servidor, antes de cualquier loader hijo: sin cookie o `/me` inválido → `/login`) y su `loader` fuerza que las navegaciones del cliente pasen por el servidor. No repitas la verificación de sesión en la página.
- **De invitado** (login, recuperar contraseña…): dentro de `routeFiles.hideAuth`.
- **Pública** sin splash ni layout (como `close-session` o `auth/redirect`): `route(...)` al nivel superior, antes del bloque `splash`.
- `route('*', routeFiles.notFound)` va siempre al final.

Módulo de ruta (`app/routes/<nombre>.tsx`): delgado. `meta()`, y si hace falta `loader`/`action`/`middleware`/`headers`; el `default` solo renderiza `<Feature>Module`. Tipos generados: `import type { Route } from './+types/<nombre>'` (los crea `react-router typegen`).

## Menú lateral y barra superior

Una ruta privada no aparece sola en el menú:

- `app/shared/components/menu-lateral/LateralMenu.tsx`: agrega una entrada a `MENU_ITEMS` (icono de `react-icons`). El ítem activo se calcula con `pathname === path` (sin estado, efecto ni índices):

  ```tsx
  const MENU_ITEMS: IMenuItem[] = [
    { path: mapRoutes.home, label: 'Inicio', Icon: FaHouse },
    { path: mapRoutes.dashboard, label: 'Dashboard', Icon: FaRegCopy },
    { path: mapRoutes.users, label: 'Usuarios', Icon: FaUsers }, // ← nueva
  ]
  ```

- `app/shared/components/top-statusbar/TopStatusBar.tsx`: agrega el título de la ruta al objeto `TITLES` (`[mapRoutes.users]: 'Usuarios'`).

## Loader/action vs TanStack Query

| Necesidad                                              | Dónde                                                                       |
| ------------------------------------------------------ | --------------------------------------------------------------------------- |
| Datos del backend para pintar una página               | TanStack Query vía `/api/*` (ver `api-tanstack-query.md`)                   |
| Sesión / usuario, configuración pública, redirecciones | `loader` (servidor)                                                         |
| Formularios que cambian la sesión (login, logout)      | `action` + `<Form method="post" action={mapRoutes.x}>` de `react-router`    |
| Proteger rutas                                         | `middleware` (`requireAuthMiddleware`, `redirectIfAuthenticatedMiddleware`) |

- Logout y cualquier cambio de estado: **solo por POST** (nunca un GET que modifique). Ejemplo: `CloseSessionModal` hace `<Form method="post" action={mapRoutes.closeSession}>`.
- En un `loader`/`action`, llama al backend con `backendFetch`, nunca con axios ni con `fetch` a `API_BASE_URL`:

  ```ts
  import { backendFetch } from '~/shared/auth/backend.server'

  export async function loader({ context }: Route.LoaderArgs) {
    // 401 sin refresh posible → redirect a /login (onUnauthorized: 'redirect')
    const res = await backendFetch(context, '/v1/orders')
    return res.json()
  }
  ```

  Opciones: `json` (body JSON), `auth: true | 'optional' | false`, `onUnauthorized: 'redirect' | 'return'`, `signal`.

- Errores de `action` que la UI muestra: `return data({ error: '...' }, { status })`; la página los lee con `useActionData` desde su hook (como `useLogin`). Éxito: `redirect(mapRoutes.x)`.
- Lo que devuelve un loader viaja al navegador: **nunca** tokens ni secretos.

## BFF y sesión (no romper)

- `app/routes/api.$.ts` reenvía `/api/*` → `API_BASE_URL` con Bearer desde la cookie, lista blanca de headers, chequeo de mismo origen para métodos no seguros y `Cache-Control: no-store`. No agregues otro proxy ni expongas `API_BASE_URL`.
- Sesión: `app/shared/auth/session.server.ts` (cookie `__session` httpOnly firmada; el middleware raíz emite el `Set-Cookie`). Usa `getSessionHandle(context)` / `getSessionUser(context)`; no llames a `commitSession` a mano.
- `/me`: `ensureFreshUser(context)` (memo por request). El loader raíz lo revalida en cada cambio de ruta (`shouldRevalidate`) y resincroniza Redux (`setUserInfo`).
- Contrato de auth con el backend (rutas `/v1/auth/*` y parsers): **solo** en `auth.config.server.ts`.
- Tipos compartidos cliente/servidor sin secretos: `auth.types.ts` (el único de `shared/auth/` que puede importar el cliente).

## `AUTH_LOGIN_MODE`

`1` todos · `2` Google+Microsoft · `3` correo+Google · `4` correo+Microsoft · `5` solo correo (defecto) · `6` solo Google · `7` solo Microsoft. Otro valor detiene el arranque.

- Se lee en `auth.env.server.ts` (`LOGIN_MODES`, `getAuthSettings`, `isProviderEnabled`).
- La UI recibe los métodos por el `loader` de `/login` (`getPublicLoginConfig`) y solo muestra esos; la `action` **rechaza con 403** los deshabilitados. Si añades un proveedor, valida en el servidor, no solo ocultando botones.
- MSAL (`~/configs/msal.service`) y Google Identity Services se cargan solo si su proveedor está habilitado (`import()` dinámico / script perezoso). No los importes de forma estática.
