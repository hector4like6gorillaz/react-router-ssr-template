import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLoaderData,
  useRouteLoaderData,
  type ShouldRevalidateFunction,
} from 'react-router'

import type { Route } from './+types/root'
import { Provider } from 'react-redux'
import { makeStore } from './store'
import { persistConfig } from './store/persist.config'
import { setupPersistence } from './store/persistence'
import { initialUserState, setUserInfo } from './store/reducers/userSlice'
import { sessionMiddleware } from './shared/auth/session.server'
import { clientIpMiddleware } from './shared/auth/client-ip.server'
import { ensureFreshUser } from './shared/auth/backend.server'
import type { EnvConfig } from './types/window.d'
import { ToastContainer } from 'react-toastify'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ConfigProvider } from 'antd'
import { useEffect, useState } from 'react'
import globalStyles from '~/styles/index.css?url'
import toastifyStyles from 'react-toastify/dist/ReactToastify.css?url'
//import logoPng from './assets/logos/logo.png'

export const links: Route.LinksFunction = () => [
  { rel: 'stylesheet', href: globalStyles },
  //{ rel: 'icon', href: logoPng },
  { rel: 'stylesheet', href: toastifyStyles },
]

// Lee/escribe la cookie de sesión una vez por petición (ver session.server.ts).
export const middleware: Route.MiddlewareFunction[] = [
  clientIpMiddleware,
  sessionMiddleware,
]

/**
 * Datos públicos para el cliente: el usuario de la sesión (sin tokens) y
 * la configuración NO sensible de entorno que se expone en window.ENV.
 *
 * El usuario se confirma contra el backend (/me, con refresh automático)
 * en cada carga completa y en cada navegación del cliente (ver
 * shouldRevalidate). Si la sesión ya no es válida devuelve null y la
 * cookie se borra en la misma respuesta.
 */
export async function loader({ context }: Route.LoaderArgs) {
  const env: EnvConfig = {
    ENVIRONMENT: process.env.ENVIRONMENT,
  }

  return {
    user: await ensureFreshUser(context),
    env,
  }
}

/**
 * Por defecto React Router NO vuelve a ejecutar el loader raíz al navegar
 * entre rutas (solo tras actions o cambios de search params). Aquí se fuerza
 * en cada cambio de ruta para revalidar /me y resincronizar Redux
 * ("pseudo-refresco"). Coste: una llamada a /me por navegación; para
 * reducirla, devolver `defaultShouldRevalidate` o limitar por pathname.
 */
export const shouldRevalidate: ShouldRevalidateFunction = ({
  currentUrl,
  nextUrl,
  defaultShouldRevalidate,
}) => currentUrl.pathname !== nextUrl.pathname || defaultShouldRevalidate

// Serializa sin permitir cerrar el <script> desde los datos.
const serializeEnv = (env: EnvConfig) =>
  JSON.stringify(env).replace(/</g, '\\u003c')

export function Layout({ children }: { children: React.ReactNode }) {
  const rootData = useRouteLoaderData<typeof loader>('root')

  useEffect(() => {
    try {
      const storedTheme = localStorage.getItem('theme')
      const systemDark = window.matchMedia(
        '(prefers-color-scheme: dark)',
      ).matches

      if (storedTheme === 'dark' || (!storedTheme && systemDark)) {
        document.documentElement.classList.add('dark')
      } else {
        document.documentElement.classList.remove('dark')
      }
    } catch (e) {
      console.error('Error setting theme', e)
    }
  }, [])

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        {/*
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        */}
        <meta name="viewport" content="width=1280" />
        <Meta />
        <Links />

        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var storedTheme = localStorage.getItem('theme');
                  var systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  var d = document.documentElement;
                  
                  if (storedTheme === 'dark' || (!storedTheme && systemDark)) {
                    d.classList.add('dark');
                  } else {
                    d.classList.remove('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body>
        {children}
        {rootData && (
          <script
            dangerouslySetInnerHTML={{
              __html: `window.ENV = ${serializeEnv(rootData.env)};`,
            }}
          />
        )}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  )
}

export default function App() {
  const PRIMARY_APP_COLOR = '#334155'

  // One QueryClient per app instance. Created in state so SSR renders do not
  // share a single module-level client across requests (hydration-safe).
  const [queryClient] = useState(() => new QueryClient())

  // Store en memoria por instancia de la app (no singleton de módulo),
  // hidratado con el usuario que resolvió el servidor.
  const { user } = useLoaderData<typeof loader>()
  const [store] = useState(() =>
    makeStore({
      user: {
        ...initialUserState,
        userInfo: user,
        isAuthenticated: user !== null,
      },
    }),
  )

  // El loader raíz se revalida en cada navegación (/me) y tras
  // login/logout: resincroniza Redux con el usuario confirmado.
  useEffect(() => {
    store.dispatch(setUserInfo(user))
  }, [store, user])

  // Persistencia opt-in: se rehidrata DESPUÉS de hidratar (useEffect solo
  // corre en el cliente), así el HTML del SSR y el primer render coinciden.
  useEffect(() => setupPersistence(store, persistConfig), [store])

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: PRIMARY_APP_COLOR,
          controlOutline: `${PRIMARY_APP_COLOR}33`,
        },
      }}
    >
      <Provider store={store}>
        <QueryClientProvider client={queryClient}>
          <ToastContainer
            position="bottom-right"
            autoClose={10000}
            newestOnTop
            closeOnClick={false}
            pauseOnHover
            draggable
            theme="colored"
            stacked
          />

          <Outlet />
        </QueryClientProvider>
      </Provider>
    </ConfigProvider>
  )
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = 'Oops!'
  let details = 'An unexpected error occurred.'
  let stack: string | undefined

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? '404' : 'Error'
    details =
      error.status === 404
        ? 'The requested page could not be found.'
        : error.statusText || details
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message
    stack = error.stack
  }

  return (
    <main className="pt-16 p-4 container mx-auto">
      <h1>{message}</h1>
      <p>{details}</p>
      {stack && (
        <pre className="w-full p-4 overflow-x-auto">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  )
}
