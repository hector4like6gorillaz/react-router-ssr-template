# 🚀 Template Empresarial React Router 8

Template **production-ready** diseñado para construir **aplicaciones web escalables, seguras y altamente dinámicas** utilizando **React Router 8**, **Vite**, **Redux Toolkit**, **React Query** y **Docker**.

Esta plantilla está pensada para proyectos empresariales que necesitan:

- Arquitectura escalable
- Autenticación corporativa (Azure AD)
- Manejo avanzado de estado
- Variables de entorno en **runtime**
- Despliegue en contenedores

---

# 📖 Tabla de Contenidos

- [Introducción](#introducción)
- [Stack Tecnológico](#stack-tecnológico)
- [Por qué existe este Template](#por-qué-existe-este-template)
- [Conceptos Clave](#conceptos-clave)
- [Arquitectura del Proyecto](#arquitectura-del-proyecto)
- [Estructura de Carpetas](#estructura-de-carpetas)
- [Variables de Entorno](#variables-de-entorno)
- [Desarrollo](#desarrollo)
- [Data Fetching Strategy](#9-data-fetching-strategy)
- [Authentication](#10-authentication)
- [State Management](#11-state-management)
- [Storage Strategy](#12-storage-strategy)
- [Environment Variables Architecture](#13-environment-variables-architecture)
- [Runtime Configuration System](#14-runtime-configuration-system)
- [Styling System](#15-styling-system)
- [Routing Architecture](#16-routing-architecture)
- [Security Strategy](#17-security-strategy)
- [Project Philosophy](#18-project-philosophy)
- [When to Use This Template](#19-when-to-use-this-template)
- [Autor](#autor)

---

# Introducción

Este proyecto es un **boilerplate de grado empresarial** diseñado para construir aplicaciones web **escalables, seguras y altamente dinámicas**.

Está construido sobre **React Router 8** (la evolución del framework Remix) y optimizado para desplegarse en **entornos contenerizados como Docker o Kubernetes**.

El objetivo principal de este template es proporcionar una **estructura sólida** que resuelva problemas comunes en aplicaciones modernas, como:

- Inyección de variables de entorno en **tiempo de ejecución (Runtime)**
- Autenticación empresarial con **Azure Active Directory**
- Manejo avanzado de estado usando **Redux Toolkit y React Query**
- Arquitectura modular basada en **Feature Based Architecture**
- Preparación para despliegues en **infraestructura containerizada**

Este template permite iniciar proyectos empresariales con una **base robusta desde el primer momento**, evitando tener que diseñar toda la arquitectura desde cero.

# Stack Tecnológico

Este proyecto utiliza tecnologías modernas del ecosistema de React para garantizar **rendimiento, mantenibilidad y escalabilidad**.

| Categoría          | Tecnología                     |
| ------------------ | ------------------------------ |
| Core               | React 19                       |
| Routing            | React Router v8                |
| Lenguaje           | TypeScript                     |
| Build Tool         | Vite v8                        |
| Estado Global      | Redux Toolkit                  |
| Estado de Servidor | React Query                    |
| Estilos            | Tailwind CSS v4                |
| Componentes UI     | Ant Design                     |
| Iconos             | React Icons                    |
| Autenticación      | Azure MSAL                     |
| Sesión             | Cookie httpOnly (React Router) |
| Cliente HTTP       | Axios                          |
| DevOps             | Docker                         |
| Calidad de Código  | ESLint                         |

### Librerías adicionales

- **driver.js** → Tours interactivos dentro de la aplicación
- **react-toastify** → Sistema de notificaciones

# Por qué existe este Template

Cuando los proyectos frontend crecen a nivel empresarial, normalmente necesitan ser **contenedorizados con Docker** y posteriormente **orquestados con Kubernetes**.

Sin embargo, el stack tradicional **React + Vite (SPA)** presenta una limitación importante:

Las **variables de entorno se inyectan en tiempo de compilación (build-time)**.

Esto rompe uno de los principios fundamentales de Docker:

> **Build Once, Deploy Anywhere**

En este escenario se termina generando **una imagen distinta por cada entorno**:

- Desarrollo
- QA
- Producción

Este template soluciona ese problema integrando:

- **React Router 8**
- **Servidor personalizado Node + Express**

Esto permite:

- Inyectar variables de entorno **en tiempo de ejecución (runtime)**
- Usar **una única imagen Docker para todos los entornos**
- Configurar dinámicamente el frontend al iniciar el contenedor

# Conceptos Clave

Para entender cómo funciona este proyecto es importante conocer los siguientes conceptos.

---

## Variables de entorno en Runtime

Las variables de entorno **no se inyectan en build**.

En su lugar, el **servidor Express** lee las variables del sistema y las expone al cliente mediante:

```javascript
window.ENV // solo valores públicos, inyectado por el loader raíz
```

Esto permite que la aplicación se configure dinámicamente según el entorno.

Proxy BFF (/api/_)
El navegador llama a /api/_; la resource route app/routes/api.$.ts reenvía a API_BASE_URL
(igual en dev y prod, sin CORS) y agrega el Bearer desde la cookie de sesión httpOnly.

Peticiones API Seguras
Axios (SERVICE / AUTHSERVICE, hoy equivalentes) no maneja tokens: la cookie viaja sola y
el servidor inyecta Authorization. Un 401 del BFF redirige a /login.

---

# Arquitectura del Proyecto

La arquitectura del proyecto sigue un enfoque **híbrido** combinando:

- **SSR (Server Side Rendering)**
- **Client Side Rendering**

y está estructurada mediante **Feature Based Architecture**.

---

## ¿Por qué usar un enfoque híbrido?

Aunque React Router 8 soporta SSR mediante loaders, muchos entornos backend presentan **Cold Starts** (tiempo de arranque cuando el servicio está inactivo).

Si todo el fetching inicial dependiera del SSR, el usuario vería **una pantalla en blanco** mientras el backend se inicia.

Para evitar esto:

- La lógica de llamadas a API se abstrae a **Custom Hooks**
- Se utiliza **React Query** para manejar el fetching
- La UI puede renderizarse inmediatamente con **skeleton loaders**

---

## Principios Arquitectónicos

### Feature Based Architecture

El código se organiza por **dominio de negocio**, no por tipo de archivo.

Ejemplo de features:

- Login
- Dashboard
- Home

Cada feature contiene:

- API
- Hooks
- Interfaces
- Páginas

---

### Infraestructura Compartida

Todo lo reutilizable vive en:

/shared

Ejemplos:

- seguridad
- componentes UI genéricos
- configuración de Axios
- utilidades

---

### Abstracción de API

Las llamadas al backend se centralizan y se dividen en:

- **services**
- **queries**
- **mutations**

# Estructura de Carpetas

El proyecto sigue una arquitectura **modular y escalable**, organizada por **dominio de negocio (features)** y **recursos compartidos (shared)**.

Esto permite que el código crezca de forma ordenada y que cada módulo sea fácil de mantener o extender.

---

## Estructura General

```bash
app
│
├── assets
│   ├── fonts
│   ├── images
│   └── lotties
│
├── features
│   ├── home
│   │   ├── api
│   │   ├── hooks
│   │   ├── pages
│   │   └── interfaces
│   │
│   ├── dashboard
│   │   ├── api
│   │   ├── hooks
│   │   └── pages
│
├── interfaces
│   ├── errors
│   └── global
│
├── routes
│   └── rutas basadas en archivos de React Router
│
├── shared
│   ├── components
│   ├── configs
│   ├── hooks
│   ├── http
│   ├── integrations
│   ├── storage
│   └── utils
│
├── store
│   ├── slices
│   └── index.ts
│
├── styles
│   ├── globals.css
│   └── theme
│
└── root.tsx
```

---

# Descripción de Carpetas

## assets

Contiene todos los recursos estáticos utilizados por la aplicación.

```
assets
```

Ejemplos:

- imágenes
- fuentes
- animaciones lottie
- iconos personalizados

---

## features

Aquí vive **la lógica de negocio de la aplicación**.

Cada carpeta representa una **feature o módulo funcional del sistema**.

Ejemplos:

- login
- dashboard
- home
- usuarios
- reportes

Dentro de cada feature pueden existir carpetas como:

```
api
hooks
pages
interfaces
constants
```

Esto permite que cada módulo sea **autosuficiente y desacoplado**.

---

## interfaces

Define **tipos globales de TypeScript** utilizados en diferentes partes de la aplicación.

Ejemplos:

- interfaces de errores
- tipos compartidos
- estructuras base de respuestas API

---

## routes

Contiene las **rutas basadas en archivos** utilizadas por React Router.

Aquí se definen las páginas accesibles por URL.

---

## shared

Contiene **infraestructura reutilizable** que puede ser utilizada por múltiples features.

Ejemplos:

```
shared
```

### components

Componentes reutilizables globales como:

- tablas
- modales
- loaders
- layouts

### configs

Configuraciones globales del sistema.

Ejemplos:

- variables de entorno
- configuración de Azure
- mapas de rutas
- configuraciones generales

### hooks

Custom hooks reutilizables en diferentes partes de la aplicación.

### http

Configuración del cliente HTTP.

Ejemplo:

- instancias de Axios
- interceptores
- manejo de tokens

### integrations

Integraciones externas como:

- autenticación con Azure
- librerías externas

### auth

Sesión en cookie httpOnly y llamadas servidor → backend (`*.server.ts`, solo servidor).

### utils

Funciones utilitarias compartidas.

Ejemplos:

- formateadores
- validaciones
- helpers generales

---

## store

Configuración del **estado global de la aplicación** utilizando Redux Toolkit.

Ejemplo:

```
store
```

Contiene:

- slices
- reducers
- configuración del store

---

## styles

Contiene los estilos globales del proyecto.

Ejemplos:

```
styles
```

- estilos globales
- configuración de Tailwind
- temas visuales

---

## root.tsx

Archivo raíz de la aplicación.

Se encarga de:

- inicializar React Router
- cargar proveedores globales
- renderizar el layout principal de la aplicación

# Variables de Entorno

Plantilla completa y comentada en `env.example`. Se leen **solo en el servidor** (`process.env`):

- en desarrollo, `vite.config.ts` carga `.env.<mode>` (`npm run dev:qa` → `.env.qa`);
- en producción, `server/config/env.js` carga `.env.<APP_ENV>` o `/secrets/.env` (Secret Manager).

Al arrancar, `app/entry.server.tsx` ejecuta `validateServerEnv()` (`app/shared/auth/auth.env.server.ts`) y el proceso termina con un error claro si falta algo. Ver la sección 13.

## Variables requeridas

| Variable                               | Obligatoria                  | Descripción                                                                                                                                                        |
| -------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `API_BASE_URL`                         | sí                           | URL del backend (solo servidor).                                                                                                                                   |
| `SESSION_SECRET`                       | sí                           | ≥ 32 caracteres (`openssl rand -base64 32`). El valor de ejemplo se rechaza en producción.                                                                         |
| `SESSION_MAX_AGE_SECONDS`              | no (7 días)                  | Vida de la cookie de sesión.                                                                                                                                       |
| `SESSION_COOKIE_SECURE`                | no (`auto`)                  | `auto` = Secure solo en producción; `false` permite probar un build de producción por HTTP en una red local (arranca con warning). **En internet, siempre HTTPS.** |
| `TRUST_PROXY`                          | no (`1`)                     | Saltos de proxy de confianza para calcular la IP real del cliente (`req.ip`). `0` sin proxy. No usar `true`.                                                       |
| `AUTH_LOGIN_MODE`                      | no (5)                       | Métodos de login habilitados (1–7, ver sección 10).                                                                                                                |
| `GOOGLE_CLIENT_ID`                     | si el modo incluye Google    | Client ID OAuth (web).                                                                                                                                             |
| `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`   | si el modo incluye Microsoft | App registration de Entra ID.                                                                                                                                      |
| `AZURE_REDIRECT_URI`, `AZURE_JWKS_URL` | no                           | Redirect (por defecto `<origen>/auth/redirect`) y authority personalizada.                                                                                         |
| `ENVIRONMENT`                          | no                           | Público: se expone como `window.ENV.ENVIRONMENT`.                                                                                                                  |

# Desarrollo

Esta sección explica cómo preparar el entorno local, ejecutar el proyecto y generar builds para producción.

---

## Prerrequisitos

Asegúrate de tener instaladas las siguientes herramientas:

- **Node.js 26 LTS** (ver `.nvmrc`; mínimo 22.22 por React Router 8)
- **npm 11** (incluido con Node). El proyecto usa `package-lock.json`; yarn ya no se usa.

Puedes verificar tus versiones con:

```bash
node -v
npm -v
```

---

## Instalación

Clona el repositorio e instala las dependencias del proyecto.

```bash
npm ci
```

`.npmrc` aplica por defecto `ignore-scripts=true` y `min-release-age=14` (solo versiones publicadas hace 14+ días). Para agregar una dependencia: `npm install <paquete>` (se guarda con versión exacta).

---

## Ejecutar el proyecto en desarrollo

Para iniciar el servidor de desarrollo con **Hot Module Replacement (HMR)**:

```bash
npm run dev
```

Una vez iniciado, la aplicación estará disponible en:

```
http://localhost:5173
```

---

## Modos de entorno disponibles

El proyecto soporta diferentes configuraciones de entorno utilizando `vite --mode`.

```bash
npm run dev:dev
npm run dev:qa
npm run dev:prod
npm run dev:localdev
```

Cada comando carga variables de entorno distintas según el archivo correspondiente:

```
.env.dev
.env.qa
.env.prod
.env.localdev
```

Esto permite simular distintos entornos durante el desarrollo.

---

## Construcción para producción

Para generar el build optimizado del proyecto:

```bash
npm run build
```

Este comando generará la carpeta de salida con los archivos necesarios para producción.

---

## Ejecutar el servidor en producción

Después de construir el proyecto, puedes iniciar el servidor de producción con:

```bash
npm start
```

El servidor Express cargará el build generado y expondrá la aplicación lista para ser desplegada.

---

## Puertos por defecto

| Servicio    | Dirección                   |
| ----------- | --------------------------- |
| Frontend    | http://localhost:5173       |
| API Backend | definido por `API_BASE_URL` |

Durante el desarrollo, el proxy de Vite intercepta automáticamente las peticiones hacia:

```
/api
```

y las redirige al backend configurado.

```

```

## 9. Data Fetching Strategy

La estrategia de consumo de datos del proyecto está diseñada para mantener **separación de responsabilidades**, **caché eficiente** y **código mantenible**.

El flujo de peticiones se organiza en tres capas principales:

```
api → hooks → UI
```

---

### 1. Capa API

Cada **feature** define sus servicios de API dentro de:

```
features/<feature>/api
```

Aquí se implementan funciones responsables de realizar peticiones HTTP utilizando **Axios**.

Ejemplo:

```
features/users/api/getUsers.ts
features/dashboard/api/getStats.ts
```

Estas funciones **solo se encargan de llamar al backend**.

---

### 2. Capa de Hooks

Las llamadas a la API se consumen mediante **custom hooks** que utilizan **React Query**.

Ubicación:

```
features/<feature>/hooks
```

Ejemplo:

```
features/users/hooks/useUsers.ts
```

Los hooks manejan:

- caching
- re-fetching automático
- loading states
- error states

Esto permite que los componentes UI se mantengan **simples y declarativos**.

---

### 3. Uso en la UI

Los componentes o páginas simplemente consumen el hook:

```tsx
const { data, isLoading, error } = useUsers()
```

Esto elimina la necesidad de manejar manualmente:

- estados de loading
- manejo de errores
- sincronización de datos

---

### Beneficios de esta estrategia

- Separación clara entre **infraestructura y UI**
- Caché automática gracias a **React Query**
- Fácil reutilización de lógica de datos
- Código más limpio y predecible

---

# 10. Authentication (BFF + cookie httpOnly, multi-proveedor)

Tres métodos de login, todos resueltos **en el servidor de React Router** (patrón BFF). El JavaScript del navegador **nunca ve** el access/refresh token del backend: viven en la cookie `__session` (httpOnly, `secure` en producción, `sameSite=lax`, firmada).

## Métodos habilitados: `AUTH_LOGIN_MODE`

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

## Flujo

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

## IP real del cliente hacia el backend

Como todo pasa por el BFF, el backend vería una sola IP. Por eso cada llamada servidor → backend (`backendFetch`, login, refresh, logout, `/me` y el proxy `/api/*`) envía `X-Forwarded-For: <IP del cliente>`:

- **Producción (`server/server.js`)**: Express calcula `req.ip` con `trust proxy = TRUST_PROXY` (por defecto 1 salto: el reverse proxy). `getLoadContext` lo pasa al contexto de React Router (`app/shared/auth/client-ip.server.ts`). Solo se confía en las últimas `TRUST_PROXY` entradas del `X-Forwarded-For` entrante: lo que el navegador añada más a la izquierda se ignora, y el header del navegador nunca se reenvía tal cual (el valor se construye desde `req.ip`).
- **`TRUST_PROXY` debe coincidir con la topología real**: si Express queda expuesto directamente (sin nginx delante) usa `TRUST_PROXY=0`; con `1` y sin proxy, el cliente podría elegir su IP enviando un `X-Forwarded-For` de una sola entrada.
- **Dev (`react-router dev`)**: no hay Express; un plugin de `vite.config.ts` copia la IP del socket (`req.socket.remoteAddress`) a un header interno que sobrescribe cualquier valor del cliente. Solo se lee si el contexto no trae IP y `NODE_ENV !== 'production'`. En dev no hay proxy delante, así que es la IP real (normalmente `127.0.0.1`/`::1`).
- El backend debe confiar en `X-Forwarded-For` **solo** cuando la petición viene del BFF (p. ej. `trust proxy` de 1 salto en NestJS/Express y backend no expuesto a internet).

## Contrato asumido con el backend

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

## Piezas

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

## Configurar Google (Google Cloud Console)

1. Crea o elige un proyecto en <https://console.cloud.google.com/>.
2. **APIs y servicios → Pantalla de consentimiento de OAuth** (Google Auth Platform → Branding/Audience): tipo _Externo_ (o _Interno_ si es Workspace), nombre de la app, correo de soporte, dominios autorizados. Mientras esté en _Testing_, agrega usuarios de prueba.
3. **Credenciales → Crear credenciales → ID de cliente de OAuth → Aplicación web.**
4. **Orígenes de JavaScript autorizados**: `http://localhost`, `http://localhost:5173` (dev) y `https://tu-dominio` (prod). Para el botón de GIS en modo popup no hace falta "URI de redireccionamiento".
5. Copia el _Client ID_ a `GOOGLE_CLIENT_ID` (no hay client secret en el front). Usa `AUTH_LOGIN_MODE` 1, 2, 3 o 6.
6. El backend debe validar el ID token con ese mismo Client ID como audiencia.
7. Si agregas una CSP: `script-src https://accounts.google.com/gsi/client`, `frame-src https://accounts.google.com/gsi/`, `connect-src https://accounts.google.com/gsi/`, `style-src https://accounts.google.com/gsi/style`; y si usas `Cross-Origin-Opener-Policy`, debe ser `same-origin-allow-popups`.

## Configurar Microsoft (Entra ID)

1. <https://entra.microsoft.com/> → **Identity → Applications → App registrations → New registration**.
2. _Supported account types_: solo tu tenant (single tenant) o multitenant según el caso.
3. _Redirect URI_: plataforma **Single-page application (SPA)** con `http://localhost:5173/auth/redirect` y `https://tu-dominio/auth/redirect` (la página puente de MSAL v5; debe coincidir exactamente).
4. Copia _Application (client) ID_ → `AZURE_CLIENT_ID` y _Directory (tenant) ID_ → `AZURE_TENANT_ID`. Usa `AUTH_LOGIN_MODE` 1, 2, 4 o 7.
5. _API permissions_: `openid`, `profile`, `email` (Microsoft Graph, delegados) — ya vienen por defecto con `User.Read`.
6. No se usa client secret en el front. El backend valida el ID token (JWKS de `https://login.microsoftonline.com/<tenant>/discovery/v2.0/keys`, `aud` = client ID, `iss` del tenant).

---

# 11. State Management

| Tipo de estado     | Herramienta                                  | Ejemplos                        |
| ------------------ | -------------------------------------------- | ------------------------------- |
| Datos del servidor | **TanStack Query** (vía `/api/*`) o `loader` | listas, detalle, catálogos      |
| Sesión / usuario   | `loader` raíz → **Redux** (`user`)           | nombre, rol (nunca tokens)      |
| UI / cliente       | **Redux Toolkit**                            | menú colapsado, filtros locales |

El store se crea **uno por petición SSR / por pestaña** (`makeStore` en `app/store/index.ts`), nunca como singleton de módulo, para no mezclar usuarios en el servidor. Hooks tipados: `useAppSelector`, `useAppDispatch`.

---

# 12. Storage Strategy (persistencia opt-in)

Por defecto **nada** se guarda en el navegador: Redux vive en memoria. Los tokens están en la cookie httpOnly.

## Cómo marcar algo como persistente

Edita **solo** `app/store/persist.config.ts`:

```ts
export const persistWhitelist: Whitelist = {
  navigation: ['collapseDesktop'], // solo esas claves del slice
  // counter: true,                // o el slice completo
}
```

- Se guarda en `localStorage` bajo `app-state:v<PERSIST_VERSION>` (con `try/catch`; si el storage no está disponible simplemente no persiste).
- Si cambias la forma de lo persistido, **sube `PERSIST_VERSION`**: las versiones anteriores se borran.
- **Guarda anti-secretos**: aunque estén en la lista, se descartan (con error en consola) las claves cuyo nombre contenga `token`, `secret`, `password`, `jwt`, `session`, `cookie`, `credential`, `authorization` o `apiKey`, y cualquier valor con forma de JWT. Lo leído del storage también se vuelve a filtrar.
- **Rehidratación**: ocurre en el cliente _después_ de hidratar (`useEffect` en `app/root.tsx`), así el HTML del SSR y el primer render coinciden (sin errores de hidratación). Consecuencia: un valor persistido se aplica un instante después del primer pintado.
- Al cerrar sesión se borra el estado persistido.
- Mecanismo: `app/store/persistence.ts` (propio, ~200 líneas, sin redux-persist).

Preferencias no sensibles fuera de Redux (p. ej. `theme`) pueden seguir en `localStorage` directo.

---

## 13. Environment Variables Architecture

| Dónde                                | Qué                                                                                                   |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `env.example`                        | Plantilla comentada de todas las variables.                                                           |
| `server/config/env.js`               | Producción: carga `.env.<APP_ENV>` o `/secrets/.env` con dotenv y muestra un diagnóstico enmascarado. |
| `vite.config.ts`                     | Desarrollo: `loadEnv(mode)` y copia a `process.env` para loaders/actions.                             |
| `app/shared/auth/auth.env.server.ts` | Lectura y **validación** de las variables de auth/sesión (`validateServerEnv`).                       |
| `app/root.tsx` (`loader`)            | Única puerta hacia el navegador: expone `window.ENV` con valores **públicos** (`ENVIRONMENT`).        |
| `app/types/window.d.ts`              | Tipo `EnvConfig` de `window.ENV`.                                                                     |
| `app/shared/utils/get-env.utils.ts`  | `getEnv('ENVIRONMENT')` en el cliente.                                                                |

Reglas:

- Los secretos (`SESSION_SECRET`, `API_BASE_URL`, tokens) **nunca** salen del servidor.
- Para exponer un valor público nuevo: agrégalo a `EnvConfig` y al objeto `env` del loader raíz.
- La configuración pública de login (métodos habilitados, client IDs de Google/Microsoft) se entrega por el `loader` de `/login`, no por `window.ENV`.
- Validación al arrancar: en producción `server/server.js` importa el build al iniciar y `entry.server.tsx` valida; si algo está mal, el proceso termina con un mensaje claro. En dev se valida al cargar el primer request.

---

## 14. Runtime Configuration System

Las variables se leen en **tiempo de ejecución** (servidor Node + Express), no en el build: una sola imagen Docker sirve para todos los entornos (_build once, deploy anywhere_).

```
Docker / Secret Manager → process.env → loaders (servidor) → window.ENV (solo valores públicos)
```

---

## 15. Styling System

El sistema de estilos del proyecto está construido utilizando **Tailwind CSS v4**, la versión más reciente del framework.

A diferencia de versiones anteriores, **Tailwind v4 elimina la necesidad de un archivo `tailwind.config.js` tradicional**, simplificando considerablemente la configuración.

---

### Ubicación de estilos

Los estilos del proyecto se organizan dentro de:

```id="style1"
app/styles
```

Ejemplo de estructura:

```id="style2"
styles
├ globals.css
├ theme
└ utilities
```

---

### Filosofía de estilos

El proyecto sigue un enfoque basado en:

- **utility-first styling**
- componentes reutilizables
- consistencia visual

Los estilos globales definen:

- colores base
- tipografía
- layouts
- variables visuales del sistema

---

### Sistema de colores

Los colores principales del proyecto se definen dentro de los archivos de estilos del sistema.

Esto permite centralizar la identidad visual y reutilizar los valores en toda la aplicación.

Ejemplos típicos:

- colores primarios
- colores secundarios
- estados de UI (success, warning, error)

---

### Integración con componentes

Los componentes utilizan clases Tailwind directamente en JSX.

Ejemplo:

```tsx id="style3"
<button className="bg-primary text-white px-4 py-2 rounded">Guardar</button>
```

Esto permite crear interfaces de usuario de forma rápida y consistente.

---

### Arquitectura de estilos

El sistema de estilos se divide en tres niveles:

```id="style4"
global styles
component styles
feature styles
```

Esto permite mantener un balance entre:

- reutilización
- encapsulamiento
- consistencia visual

## 16. Routing Architecture

El proyecto utiliza **React Router 8** con un enfoque de **File-Based Routing combinado con Route Configuration**.

Esto permite mantener una estructura de rutas **declarativa, modular y fácil de mantener**.

---

### Definición de rutas

Las rutas se definen mediante `RouteConfig` en un archivo central que utiliza las utilidades de:

```ts id="route1"
@react-router/dev/routes
```

Ejemplo simplificado del sistema de rutas:

```ts id="route2"
import { type RouteConfig, index, route } from '@react-router/dev/routes'

export default [
  index('routes/_index.tsx'),

  route('close-session', 'routes/close-session.tsx'),
  route('home', 'routes/home.tsx'),

  route('', 'routes/SplashInit.tsx', [
    route('', 'routes/hideOnAutenticated.tsx', [
      route('login', 'routes/login.tsx'),
    ]),
    route('', 'routes/PrivateRoute.tsx', [
      route('', 'routes/MainLayout.tsx', [
        route('dashboard', 'routes/dashboard.tsx'),
      ]),
    ]),
  ]),

  route('*', 'routes/404.tsx'),
]
```

---

### Capas del sistema de rutas

El sistema de navegación está organizado en varias capas que controlan el acceso y la inicialización de la aplicación.

---

#### SplashInit

Layout que muestra el splash (`SplashModule`) **solo en una carga completa**, encima del HTML ya renderizado por el servidor, hasta que React termina de hidratar; luego se desvanece. El usuario ya llega confirmado: el loader raíz valida `/me` antes de enviar el HTML. En navegaciones del cliente no aparece (la revalidación de `/me` va por `shouldRevalidate` del root).

---

#### hideOnAutenticated

Este guard evita que usuarios autenticados accedan a páginas públicas como:

```id="route3"
login
registro
recuperación de contraseña
```

Si el usuario ya está autenticado, se redirige automáticamente al dashboard (middleware de servidor).

---

#### PrivateRoute

Este guard protege rutas privadas del sistema.

Middleware de servidor (corre antes que los loaders hijos):

1. Verifica que la cookie de sesión tenga tokens.
2. Confirma el usuario con `/me` (refresca el token si hace falta).
3. Si falla, borra la cookie y redirige al login.

---

#### MainLayout

Define el layout principal de la aplicación autenticada.

Aquí se renderizan componentes comunes como:

- sidebar
- navbar
- contenedores principales
- breadcrumbs

Las páginas internas se renderizan dentro del layout mediante `Outlet`.

---

### Rutas centralizadas

Las rutas también pueden definirse mediante un mapa centralizado:

```id="route4"
shared/routes/routesMap
```

Esto permite:

- evitar rutas hardcodeadas
- reutilizar paths
- mantener consistencia en toda la aplicación.

---

## 17. Security Strategy

- **Tokens fuera del navegador**: cookie httpOnly firmada; el Bearer lo agrega el servidor (BFF).
- **Cookie Secure**: `SESSION_COOKIE_SECURE=auto` (Secure en producción). `false` solo para pruebas por HTTP en red local; en internet, siempre HTTPS.
- **Refresh con rotación**: un único punto (`backendFetch`) refresca una vez en 401 y deduplica refreshes concurrentes por proceso.
- **CSRF**: `sameSite=lax`; React Router valida `Origin` en las actions de UI; `/api/*` rechaza métodos no seguros cross-site.
- **Protección de rutas**: middleware de servidor en `PrivateRoute.tsx` (corre antes que los loaders hijos).
- **Cookie de sesión nunca se reenvía al backend** (lista blanca de headers en el proxy).
- **Cadena de suministro**: `.npmrc` con `ignore-scripts=true`, `min-release-age=14`, `save-exact=true`, `allow-git=none`; `package-lock.json` versionado; `npm ci` en Docker.

---

## 18. Project Philosophy

Este template fue creado con el objetivo de servir como **base sólida para aplicaciones empresariales modernas**.

Muchos proyectos frontend comienzan con una arquitectura simple, pero cuando el proyecto crece aparecen problemas como:

- desorganización del código
- manejo complejo del estado
- problemas con variables de entorno
- dificultades en despliegues containerizados
- lógica de autenticación duplicada

Este template busca resolver estos problemas desde el inicio.

---

### Principios del proyecto

El diseño del template se basa en varios principios fundamentales.

---

#### Escalabilidad

La arquitectura basada en **features** permite que el proyecto crezca sin perder organización.

Cada módulo puede evolucionar de forma independiente.

---

#### Separación de responsabilidades

El código está dividido claramente entre:

```id="phil1"
features
shared
store
styles
routes
```

Esto permite mantener un código limpio y fácil de mantener.

---

#### Reutilización

Las funcionalidades compartidas se centralizan dentro de:

```id="phil2"
shared
```

Esto evita duplicación de código y facilita la reutilización entre módulos.

---

#### Preparado para producción

El proyecto está diseñado pensando en entornos empresariales que utilizan:

- Docker
- CI/CD
- infraestructura cloud

Por esta razón se implementa un sistema de **runtime configuration** para manejar variables de entorno dinámicas.

---

#### Seguridad

La arquitectura incluye desde el inicio:

- autenticación empresarial
- protección de rutas
- almacenamiento cifrado
- interceptores HTTP

---

### Objetivo final

El objetivo de este template es proporcionar una base que permita a los equipos de desarrollo enfocarse en **la lógica del negocio**, sin tener que reconstruir una arquitectura compleja en cada nuevo proyecto.

## 19. When to Use This Template

Este template está diseñado principalmente para **aplicaciones empresariales modernas** que requieren una arquitectura robusta desde el inicio.

No está pensado para proyectos pequeños o prototipos simples, sino para sistemas que pueden **crecer rápidamente en complejidad y escala**.

---

### Casos de uso ideales

Este template es una buena opción cuando el proyecto necesita:

- autenticación corporativa (Azure AD, SSO, etc.)
- arquitectura escalable basada en módulos
- manejo avanzado de estado
- integración con APIs complejas
- despliegue en contenedores
- integración con pipelines CI/CD
- aplicaciones con múltiples dashboards o paneles administrativos

Ejemplos de aplicaciones donde este template funciona muy bien:

```id="usecases1"
- dashboards empresariales
- sistemas administrativos internos
- plataformas SaaS
- paneles de control para microservicios
- aplicaciones corporativas con autenticación SSO
```

---

### Cuándo NO usar este template

Este template puede ser excesivo para proyectos muy simples como:

```id="usecases2"
- landing pages
- sitios informativos
- prototipos rápidos
- aplicaciones pequeñas sin autenticación
```

En esos casos una aplicación **React SPA simple** puede ser suficiente.

---

### Filosofía de uso

La idea detrás de este proyecto es proporcionar una base que permita que un sistema:

```id="usecases3"
empiece pequeño
pero pueda escalar sin necesidad de reescribir la arquitectura
```

Esto reduce significativamente la deuda técnica a largo plazo.

---

## Autor

Configurado y desarrollado por:

**Héctor B**

Este template fue construido con el objetivo de servir como una **base sólida para proyectos frontend empresariales**, integrando buenas prácticas de arquitectura, seguridad y escalabilidad desde el inicio.

---
