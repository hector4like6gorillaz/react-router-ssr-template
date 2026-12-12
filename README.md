# Template React Router 8 (SSR + BFF)

Template frontend **vacío y listo para empezar**: trae solo la infraestructura (login multi-proveedor, sesión BFF con cookie httpOnly, layout con menú, splash, 404, cierre de sesión, store, cliente HTTP y tema de estilos). No incluye ejemplos de negocio: las convenciones para construir features están en `CLAUDE.md` y `.claude/rules/`.

## Tabla de contenidos

1. [Stack](#1-stack)
2. [Por qué existe](#2-por-qué-existe)
3. [Estructura de carpetas](#3-estructura-de-carpetas)
4. [Desarrollo](#4-desarrollo)
5. [Variables de entorno](#5-variables-de-entorno)
6. [Rutas](#6-rutas)
7. [Datos del servidor (TanStack Query)](#7-datos-del-servidor-tanstack-query)
8. [Autenticación (BFF + cookie httpOnly, multi-proveedor)](#8-autenticación-bff--cookie-httponly-multi-proveedor)
9. [Estado y persistencia opt-in](#9-estado-y-persistencia-opt-in)
10. [Estilos](#10-estilos)
11. [Seguridad](#11-seguridad)
12. [Docker](#12-docker)

---

## 1. Stack

| Categoría          | Tecnología                                                                 |
| ------------------ | -------------------------------------------------------------------------- |
| Framework          | React 19 + React Router 8 (modo framework, SSR)                            |
| Servidor           | Express 5 propio (`server/`)                                               |
| Lenguaje           | TypeScript 6                                                               |
| Build              | Vite 8                                                                     |
| Datos del servidor | TanStack Query 5 + axios (siempre contra `/api/*`, el BFF)                 |
| Estado de UI       | Redux Toolkit (en memoria, persistencia opt-in)                            |
| UI                 | antd 6 + Tailwind CSS 4 + react-icons                                      |
| Notificaciones     | react-toastify                                                             |
| Login              | Correo/contraseña, Google Identity Services, Microsoft MSAL                |
| Sesión             | Cookie httpOnly firmada (`createCookieSessionStorage`)                     |
| Calidad            | ESLint 10 (typescript-eslint, react-hooks, react-perf, sonarjs) + Prettier |

## 2. Por qué existe

Una SPA de Vite inyecta las variables de entorno **en el build**, así que acaba habiendo una imagen Docker por entorno. Aquí el HTML lo renderiza un servidor Node (React Router + Express) que lee `process.env` **en tiempo de ejecución**: una sola imagen sirve para dev, QA y producción (_build once, deploy anywhere_).

El mismo servidor hace de **BFF**: guarda los tokens del backend en una cookie httpOnly y reenvía `/api/*` al backend agregando `Authorization: Bearer`. El JavaScript del navegador nunca ve un token.

Enfoque híbrido: la sesión, la configuración pública y las redirecciones se resuelven en `loader`/`middleware` (servidor); los datos de las pantallas se piden desde el cliente con TanStack Query, así la página se pinta de inmediato aunque el backend tarde (cold starts).

## 3. Estructura de carpetas

```
app/
├── root.tsx                 Layout HTML, loader raíz (/me + window.ENV), providers (antd, Redux, Query, toasts)
├── routes.ts                Registro de rutas (RouteConfig declarado a mano)
├── entry.server.tsx         Render SSR y validación de variables al arrancar
├── routes/                  Módulos de ruta delgados (meta, loader, action, middleware)
│   ├── _index.tsx           / → redirige a /home
│   ├── SplashInit.tsx       Layout con splash en carga completa
│   ├── hideOnAuthenticated.tsx  Rutas de invitado (login)
│   ├── PrivateRoute.tsx     Middleware de sesión para rutas privadas
│   ├── MainLayout.tsx       Menú lateral + barra superior
│   ├── home.tsx, dashboard.tsx, login.tsx, close-session.tsx, 404.tsx
│   ├── auth-redirect.tsx    Página puente de MSAL v5
│   └── api.$.ts             BFF: proxy /api/* → API_BASE_URL
├── features/<feature>/      api/ hooks/ pages/ components/ interfaces/ (solo las que use)
│   ├── login/               Login multi-proveedor
│   ├── splash/              Pantalla de carga
│   ├── close-session/       Despedida y limpieza del estado del cliente
│   ├── 404/                 Página no encontrada
│   └── home/, dashboard/    Páginas vacías de bienvenida
├── interfaces/              Tipos globales: IBaseApi<T>, IPagination<T>, IApiErrorResponse, IUserInfo
├── shared/
│   ├── auth/                Sesión, middleware y backendFetch (*.server.ts = solo servidor)
│   ├── http/axios.ts        SERVICE / SERVICE_FORMDATA (baseURL '/api')
│   ├── routes/routesMap.ts  mapRoutes (paths centralizados)
│   ├── components/          ModalCustom, menú lateral, barra superior
│   ├── hooks/               useHydrated
│   └── utils/               notifyToast, getEnv, utilidades de texto
├── store/                   makeStore, slice user, persistencia opt-in
├── styles/                  Tailwind 4 + tokens @theme, overrides de antd, theme.ts
├── configs/                 MSAL (carga diferida)
├── assets/                  Logo, 404.svg, fuentes (Bariol, Aktiv Grotesk Bold)
└── types/                   window.ENV y Google Identity Services
server/                      Express de producción (estáticos, trust proxy, /internal)
```

## 4. Desarrollo

Requisitos: **Node 26** (ver `.nvmrc`; mínimo 22.22) y **npm 11**.

```bash
npm ci                   # instala (respeta .npmrc)
cp env.example .env.dev  # y completa los valores
npm run dev:dev          # http://localhost:5173 con .env.dev
```

`.npmrc` aplica `ignore-scripts=true`, `min-release-age=14` (solo versiones publicadas hace 14+ días), `save-exact=true` y `allow-git=none`. No lo relajes.

| Script                                    | Qué hace                                                               |
| ----------------------------------------- | ---------------------------------------------------------------------- |
| `npm run dev`                             | `react-router dev` con `.env`                                          |
| `npm run dev:<modo>`                      | Igual con `.env.<modo>` (`dev`, `qa`, `prod`, `localdev`, `workspace`) |
| `npm run typecheck`                       | `react-router typegen && tsc --noEmit`                                 |
| `npm run lint`                            | `eslint .` (`STRICT_LINT=true npm run lint` para el modo estricto)     |
| `npm run format` / `npm run format:check` | Prettier (sin `;`, comillas simples)                                   |
| `npm run build`                           | typegen + tsc + eslint + `react-router build`                          |
| `npm start` / `npm run start:<modo>`      | Servidor de producción (`server/server.js`) con `.env.<APP_ENV>`       |

El modo `workspace` carga `.env.workspace` y lo usa `docker-compose.yml` para correr el frontend junto al stack completo del backend (ver [Docker](#12-docker)).

En desarrollo no hay proxy de Vite: `/api/*` lo atiende la misma resource route (`app/routes/api.$.ts`) que en producción.

## 5. Variables de entorno

Plantilla comentada en `env.example`. Se leen **solo en el servidor** (`process.env`):

- en desarrollo, `vite.config.ts` carga `.env.<mode>` (`npm run dev:qa` → `.env.qa`);
- en producción, `server/config/env.js` carga `.env.<APP_ENV>` o `/secrets/.env` (Secret Manager).

Al arrancar, `app/entry.server.tsx` ejecuta `validateServerEnv()` (`app/shared/auth/auth.env.server.ts`) y el proceso termina con un error claro si falta algo.

| Variable                               | Obligatoria                  | Descripción                                                                                                                                                        |
| -------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `API_BASE_URL`                         | sí                           | URL del backend, sin `/api` (solo servidor).                                                                                                                       |
| `SESSION_SECRET`                       | sí                           | ≥ 32 caracteres (`openssl rand -base64 32`). El valor de ejemplo se rechaza en producción.                                                                         |
| `SESSION_MAX_AGE_SECONDS`              | no (7 días)                  | Vida de la cookie de sesión.                                                                                                                                       |
| `SESSION_COOKIE_SECURE`                | no (`auto`)                  | `auto` = Secure solo en producción; `false` permite probar un build de producción por HTTP en una red local (arranca con warning). **En internet, siempre HTTPS.** |
| `TRUST_PROXY`                          | no (`1`)                     | Saltos de proxy de confianza para calcular la IP real del cliente (`req.ip`). `0` sin proxy. No usar `true`.                                                       |
| `AUTH_LOGIN_MODE`                      | no (5)                       | Métodos de login habilitados (1–7, ver sección 8).                                                                                                                 |
| `GOOGLE_CLIENT_ID`                     | si el modo incluye Google    | Client ID OAuth (web).                                                                                                                                             |
| `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`   | si el modo incluye Microsoft | App registration de Entra ID.                                                                                                                                      |
| `AZURE_REDIRECT_URI`, `AZURE_JWKS_URL` | no                           | Redirect (por defecto `<origen>/auth/redirect`) y authority personalizada.                                                                                         |
| `ENVIRONMENT`                          | no                           | Público: nombre del entorno, se expone como `window.ENV.ENVIRONMENT` (`getEnv('ENVIRONMENT')`).                                                                    |
| `PORT`, `APP_ENV`                      | no                           | Solo `server/server.js`: puerto (5173) y qué `.env.<APP_ENV>` cargar (`dev` por defecto).                                                                          |

Dónde vive cada pieza:

| Archivo                              | Qué                                                                                                   |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `server/config/env.js`               | Producción: carga `.env.<APP_ENV>` o `/secrets/.env` con dotenv y muestra un diagnóstico enmascarado. |
| `vite.config.ts`                     | Desarrollo: `loadEnv(mode)` y copia a `process.env` para loaders/actions.                             |
| `app/shared/auth/auth.env.server.ts` | Lectura y **validación** de las variables de auth/sesión.                                             |
| `app/root.tsx` (`loader`)            | Única puerta hacia el navegador: expone `window.ENV` con valores **públicos** (`ENVIRONMENT`).        |
| `app/types/window.d.ts`              | Tipo `EnvConfig` de `window.ENV`.                                                                     |
| `app/shared/utils/get-env.utils.ts`  | `getEnv('ENVIRONMENT')` en el cliente.                                                                |

- Los secretos (`SESSION_SECRET`, `API_BASE_URL`, tokens) **nunca** salen del servidor.
- Para exponer un valor público nuevo: agrégalo a `EnvConfig` y al objeto `env` del loader raíz.
- La configuración pública de login (métodos habilitados, client IDs) se entrega por el `loader` de `/login`, no por `window.ENV`.

## 6. Rutas

Las rutas se declaran a mano en `app/routes.ts` (no hay file-based routing) y los paths viven en `mapRoutes` (`app/shared/routes/routesMap.ts`):

```ts
export default [
  index(routeFiles.index), // / → /home
  route('api/*', routeFiles.api), // BFF
  route(mapRoutes.msalRedirect, routeFiles.msalRedirect),
  route(mapRoutes.closeSession, routeFiles.closeSession),
  route('', routeFiles.splash, [
    route('', routeFiles.hideAuth, [route(mapRoutes.login, routeFiles.login)]),
    route('', routeFiles.private, [
      route('', routeFiles.layout, [
        route(mapRoutes.home, routeFiles.home),
        route(mapRoutes.dashboard, routeFiles.dashboard),
      ]),
    ]),
  ]),
  route('*', routeFiles.notFound), // 404 real
] satisfies RouteConfig
```

| Capa                      | Qué hace                                                                                                                                              |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SplashInit.tsx`          | Muestra el splash solo en una carga completa, encima del HTML del SSR, hasta que React hidrata. En navegaciones del cliente no aparece.               |
| `hideOnAuthenticated.tsx` | Rutas de invitado: con sesión válida redirige a `/dashboard` (middleware de servidor).                                                                |
| `PrivateRoute.tsx`        | Middleware de servidor antes de cualquier loader hijo: sin cookie o con `/me` inválido (tras intentar refresh) borra la cookie y redirige a `/login`. |
| `MainLayout.tsx`          | Menú lateral (`LateralMenu`, ítem activo por `pathname`) y barra superior (`TopStatusBar`, título por ruta).                                          |

Para agregar una página privada: path en `mapRoutes`, archivo en `routeFiles`, `route(...)` dentro de `routeFiles.layout`, entrada en `MENU_ITEMS` de `LateralMenu.tsx` y título en `TITLES` de `TopStatusBar.tsx`. Detalle en `.claude/rules/routing-and-auth.md`.

## 7. Datos del servidor (TanStack Query)

Cada feature consume el backend en capas:

```
api/<dominio>.service.ts     axios (SERVICE) contra /api/v1/...
api/<dominio>.queries.ts     useQuery
api/<dominio>.mutations.ts   useMutation
hooks/useXxx.ts              estado, toasts, onSuccess
pages/<Feature>Module.tsx    solo pinta
```

- Respuestas del backend NestJS: `IBaseApi<T>` = `{ data }`; errores: `IApiErrorResponse` = `{ statusCode, message, error, path, requestId }` (`getApiErrorMessage` para el toast).
- Un 401 del BFF (sesión expirada y refresh fallido) lo maneja el interceptor de `app/shared/http/axios.ts`, que manda a `/login`.
- Plantillas completas en `.claude/rules/api-tanstack-query.md`.

## 8. Autenticación (BFF + cookie httpOnly, multi-proveedor)

Tres métodos de login, todos resueltos **en el servidor de React Router** (patrón BFF). El JavaScript del navegador **nunca ve** el access/refresh token del backend: viven en la cookie `__session` (httpOnly, `secure` en producción, `sameSite=lax`, firmada).

### Métodos habilitados: `AUTH_LOGIN_MODE`

| Valor | Métodos                                                  |
| ----- | -------------------------------------------------------- |
| 1     | correo + Google + Microsoft                              |
| 2     | Google + Microsoft                                       |
| 3     | correo + Google                                          |
| 4     | correo + Microsoft                                       |
| **5** | **solo correo y contraseña (por defecto si está vacío)** |
| 6     | solo Google                                              |
| 7     | solo Microsoft                                           |

- Un valor fuera de 1–7 **detiene el arranque** (no se cae al 5: un typo no debe habilitar silenciosamente el login con contraseña).
- La UI (`LoginModule`) solo muestra los métodos habilitados (los recibe del `loader` de `/login`, sin secretos).
- La `action` de `/login` **rechaza con 403** cualquier proveedor deshabilitado aunque la petición se construya a mano.
- `GOOGLE_CLIENT_ID` y `AZURE_*` solo son obligatorias si su proveedor está habilitado.
- El script de Google y la librería MSAL **solo se cargan si su proveedor está habilitado** (MSAL con `import()` dinámico).

### Flujo

```
Correo:    <Form method="post" action="/login"> intent=password, email, password
Google:    Google Identity Services (botón oficial) → credential (ID token) → submit intent=google
Microsoft: MSAL v5 loginPopup → idToken (se limpia la caché de MSAL) → submit intent=microsoft

action /login → backend (ver contrato) → { accessToken, refreshToken }
             → GET /v1/auth/me → cookie __session → redirect /dashboard

Request:   Navegador → /api/* (cookie viaja sola) → app/routes/api.$.ts
           → backendFetch() agrega Authorization: Bearer <accessToken>
           → si 401: refresh UNA vez (deduplicado), actualiza cookie y reintenta
           → si el refresh falla: borra la cookie → 401 (axios redirige a /login)

/me:       el loader raíz confirma el usuario en cada carga completa y en cada
           navegación del cliente (shouldRevalidate) y resincroniza Redux.
           Las rutas privadas lo validan en su middleware (una sola llamada por request).

Logout:    <Form method="post" action="/close-session"> → POST /v1/auth/logout → borra cookie
```

### IP real del cliente hacia el backend

Como todo pasa por el BFF, el backend vería una sola IP. Por eso cada llamada servidor → backend (`backendFetch`, login, refresh, logout, `/me` y el proxy `/api/*`) envía `X-Forwarded-For: <IP del cliente>`:

- **Producción (`server/server.js`)**: Express calcula `req.ip` con `trust proxy = TRUST_PROXY` (por defecto 1 salto: el reverse proxy). `getLoadContext` lo pasa al contexto de React Router (`app/shared/auth/client-ip.server.ts`). Solo se confía en las últimas `TRUST_PROXY` entradas del `X-Forwarded-For` entrante: lo que el navegador añada más a la izquierda se ignora, y el header del navegador nunca se reenvía tal cual (el valor se construye desde `req.ip`).
- **`TRUST_PROXY` debe coincidir con la topología real**: si Express queda expuesto directamente (sin nginx delante) usa `TRUST_PROXY=0`; con `1` y sin proxy, el cliente podría elegir su IP enviando un `X-Forwarded-For` de una sola entrada.
- **Dev (`react-router dev`)**: no hay Express; un plugin de `vite.config.ts` copia la IP del socket (`req.socket.remoteAddress`) a un header interno que sobrescribe cualquier valor del cliente. Solo se lee si el contexto no trae IP y `NODE_ENV !== 'production'`. En dev no hay proxy delante, así que es la IP real (normalmente `127.0.0.1`/`::1`).
- El backend debe confiar en `X-Forwarded-For` **solo** cuando la petición viene del BFF (p. ej. `trust proxy` de 1 salto en NestJS/Express y backend no expuesto a internet).

### Contrato asumido con el backend

Centralizado en `app/shared/auth/auth.config.server.ts` (único archivo a ajustar):

| Acción    | Petición                                       | Respuesta                            |
| --------- | ---------------------------------------------- | ------------------------------------ |
| Correo    | `POST /v1/auth/login {email, password}`        | `{data:{accessToken, refreshToken}}` |
| Google    | `POST /v1/auth/google {idToken}`               | idem                                 |
| Microsoft | `POST /v1/auth/microsoft {idToken}`            | idem                                 |
| Refresh   | `POST /v1/auth/refresh {refreshToken}`         | idem (rotación)                      |
| Logout    | `POST /v1/auth/logout {refreshToken}` + Bearer | —                                    |
| Usuario   | `GET /v1/auth/me` + Bearer                     | `{data: IUserInfo}`                  |

El backend debe **verificar** los ID tokens (firma con las JWKS del proveedor, `aud` = client ID, `iss`, `exp`; en Google además `email_verified`).

### Piezas

| Archivo                                       | Responsabilidad                                                                       |
| --------------------------------------------- | ------------------------------------------------------------------------------------- |
| `app/shared/auth/auth.config.server.ts`       | Contrato con el backend (rutas y parsers).                                            |
| `app/shared/auth/auth.env.server.ts`          | `AUTH_LOGIN_MODE`, variables por proveedor, `SESSION_SECRET`, validación al arrancar. |
| `app/shared/auth/auth.types.ts`               | Tipos compartidos cliente/servidor (sin secretos).                                    |
| `app/shared/auth/session.server.ts`           | `createCookieSessionStorage` + middleware raíz que emite el `Set-Cookie`.             |
| `app/shared/auth/backend.server.ts`           | `backendFetch()`, `loginWithCredentials()`, `ensureFreshUser()` (/me), `logout()`.    |
| `app/shared/auth/auth.middleware.server.ts`   | Middleware de rutas privadas / de invitado.                                           |
| `app/routes/login.tsx`                        | `loader` (config pública) y `action` (login de los 3 proveedores).                    |
| `app/features/login/hooks/useGoogleSignIn.ts` | Carga perezosa de Google Identity Services.                                           |
| `app/configs/msal.service.ts`                 | MSAL v5 (cargado con `import()` solo si se usa).                                      |
| `app/routes/api.$.ts`                         | Proxy `/api/*` → `API_BASE_URL`.                                                      |
| `app/routes/auth-redirect.tsx`                | Página puente de MSAL v5 (`/auth/redirect`).                                          |

Para llamar al backend desde un `loader`/`action`:

```ts
import { backendFetch } from '~/shared/auth/backend.server'

export async function loader({ context }: Route.LoaderArgs) {
  const res = await backendFetch(context, '/v1/orders') // 401 sin refresh posible → redirect /login
  return res.json()
}
```

### Configurar Google (Google Cloud Console)

1. Crea o elige un proyecto en <https://console.cloud.google.com/>.
2. **APIs y servicios → Pantalla de consentimiento de OAuth** (Google Auth Platform → Branding/Audience): tipo _Externo_ (o _Interno_ si es Workspace), nombre de la app, correo de soporte, dominios autorizados. Mientras esté en _Testing_, agrega usuarios de prueba.
3. **Credenciales → Crear credenciales → ID de cliente de OAuth → Aplicación web.**
4. **Orígenes de JavaScript autorizados**: `http://localhost`, `http://localhost:5173` (dev) y `https://tu-dominio` (prod). Para el botón de GIS en modo popup no hace falta "URI de redireccionamiento".
5. Copia el _Client ID_ a `GOOGLE_CLIENT_ID` (no hay client secret en el front). Usa `AUTH_LOGIN_MODE` 1, 2, 3 o 6.
6. El backend debe validar el ID token con ese mismo Client ID como audiencia.
7. Si agregas una CSP: `script-src https://accounts.google.com/gsi/client`, `frame-src https://accounts.google.com/gsi/`, `connect-src https://accounts.google.com/gsi/`, `style-src https://accounts.google.com/gsi/style`; y si usas `Cross-Origin-Opener-Policy`, debe ser `same-origin-allow-popups`.

### Configurar Microsoft (Entra ID)

1. <https://entra.microsoft.com/> → **Identity → Applications → App registrations → New registration**.
2. _Supported account types_: solo tu tenant (single tenant) o multitenant según el caso.
3. _Redirect URI_: plataforma **Single-page application (SPA)** con `http://localhost:5173/auth/redirect` y `https://tu-dominio/auth/redirect` (la página puente de MSAL v5; debe coincidir exactamente).
4. Copia _Application (client) ID_ → `AZURE_CLIENT_ID` y _Directory (tenant) ID_ → `AZURE_TENANT_ID`. Usa `AUTH_LOGIN_MODE` 1, 2, 4 o 7.
5. _API permissions_: `openid`, `profile`, `email` (Microsoft Graph, delegados) — ya vienen por defecto con `User.Read`.
6. No se usa client secret en el front. El backend valida el ID token (JWKS de `https://login.microsoftonline.com/<tenant>/discovery/v2.0/keys`, `aud` = client ID, `iss` del tenant).

## 9. Estado y persistencia opt-in

| Tipo de estado     | Herramienta                                  | Ejemplos                   |
| ------------------ | -------------------------------------------- | -------------------------- |
| Datos del servidor | **TanStack Query** (vía `/api/*`) o `loader` | listas, detalle, catálogos |
| Sesión / usuario   | `loader` raíz → **Redux** (`user`)           | nombre, rol (nunca tokens) |
| UI / cliente       | **Redux Toolkit** (slices que agregues)      | menú colapsado, filtros    |

El store se crea **uno por petición SSR / por pestaña** (`makeStore` en `app/store/index.ts`), nunca como singleton de módulo, para no mezclar usuarios en el servidor. Hooks tipados: `useAppSelector`, `useAppDispatch`. Hoy solo existe el slice `user`.

Por defecto **nada** se guarda en el navegador. Para persistir, edita **solo** `persistWhitelist` en `app/store/persist.config.ts`:

```ts
export const persistWhitelist: Whitelist = {
  ui: ['sidebarCollapsed'], // solo esas claves del slice
  // filters: true,         // o el slice completo
}
```

- Se guarda en `localStorage` bajo `app-state:v<PERSIST_VERSION>`. Si cambias la forma de lo persistido, **sube `PERSIST_VERSION`**: las versiones anteriores se borran.
- **Guarda anti-secretos**: se descartan (con error en consola) las claves cuyo nombre contenga `token`, `secret`, `password`, `jwt`, `session`, `cookie`, `credential`, `authorization` o `apiKey`, y cualquier valor con forma de JWT. Lo leído del storage también se vuelve a filtrar.
- **Rehidratación** en el cliente _después_ de hidratar (`useEffect` en `app/root.tsx`): el HTML del SSR y el primer render coinciden.
- Al cerrar sesión se borra el estado persistido (`useCloseSession`).
- Mecanismo propio en `app/store/persistence.ts` (sin redux-persist).

## 10. Estilos

- **Tailwind 4** (sin `tailwind.config.js`): los tokens se declaran con `@theme` en `app/styles/theme.*.css` (colores, breakpoints `tablet`/`desktop`/`ultrawide`, espaciados, fuentes, sombra) e `index.css` los importa.
- **antd 6** para controles; su tema se configura en el `ConfigProvider` de `root.tsx`.
- **Color de marca, una sola fuente de verdad**: `--color-primary` en `app/styles/theme.colors.css`. `app/styles/theme.ts` lo lee (import `?raw`) y lo pasa a antd como `colorPrimary`, así `bg-primary` de Tailwind y los componentes de antd usan el mismo valor. Para cambiar el color, edita solo ese token (en `#hex`).
- `app/styles/global.css`: reset, `@font-face`, scrollbar y overrides globales de `.ant-*`.
- Fuente global: Bariol. `font-AktivBold` se usa en el título de la barra superior.
- Solo tema claro (no hay modo oscuro).
- Layout de escritorio: `<meta name="viewport" content="width=1280">`.

Convenciones en `.claude/rules/ui-styles.md`.

## 11. Seguridad

- **Tokens fuera del navegador**: cookie httpOnly firmada; el Bearer lo agrega el servidor (BFF).
- **Cookie Secure**: `SESSION_COOKIE_SECURE=auto` (Secure en producción). `false` solo para pruebas por HTTP en red local; en internet, siempre HTTPS.
- **Refresh con rotación**: un único punto (`backendFetch`) refresca una vez en 401 y deduplica refreshes concurrentes por proceso.
- **CSRF**: `sameSite=lax`; React Router valida `Origin` en las actions de UI; `/api/*` rechaza métodos no seguros cross-site.
- **Protección de rutas**: middleware de servidor en `PrivateRoute.tsx` (corre antes que los loaders hijos).
- **Cookie de sesión nunca se reenvía al backend** (lista blanca de headers en el proxy).
- **Cadena de suministro**: `.npmrc` con `ignore-scripts=true`, `min-release-age=14`, `save-exact=true`, `allow-git=none`; `package-lock.json` versionado; `npm ci` en Docker.

## 12. Docker

- `Dockerfile`: build multi-etapa (`npm ci --ignore-scripts`, build, imagen final solo con dependencias de producción, usuario `node`, `CMD ["node", "server/server.js"]`). Las variables se inyectan al arrancar el contenedor (o con `/secrets/.env`).
- `docker-compose.yml`: levanta solo el frontend con `APP_ENV=workspace` y `.env.workspace`, pensado para unirse al compose del stack completo del backend. Dentro de esa red, `API_BASE_URL` apunta al servicio del backend (p. ej. `http://backend:8080`).
- `cloudbuild.yaml`: construye y sube la imagen (`_FRONT_IMAGE_TAG`).

## Autor

Configurado y desarrollado por **Héctor B**.
