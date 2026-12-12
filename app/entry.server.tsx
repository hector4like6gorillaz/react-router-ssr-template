import { PassThrough } from 'node:stream'
import { createReadableStreamFromReadable } from '@react-router/node'
import type { EntryContext } from 'react-router'
import { ServerRouter } from 'react-router'
import { isbot } from 'isbot'
import { renderToPipeableStream } from 'react-dom/server'
import { validateServerEnv } from './shared/auth/auth.env.server'

// Se evalúa al cargar el build del servidor (al arrancar en producción, en
// la primera petición en dev): falla rápido si el entorno está mal.
validateServerEnv()

// Usado por server/server.js (getLoadContext) para pasar req.ip al contexto.
export { createServerContext } from './shared/auth/client-ip.server'

export const streamTimeout = 5000

export default function handleRequest(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  routerContext: EntryContext,
) {
  return new Promise((resolve, reject) => {
    let shellRendered = false
    // Detectamos si es un bot (Googlebot, etc) o un usuario real
    const userAgent = request.headers.get('user-agent')

    // Si es un bot, esperamos a que TODO cargue (onAllReady)
    // Si es un humano, enviamos lo que tengamos rápido (onShellReady)
    const readyOption =
      userAgent && isbot(userAgent) ? 'onAllReady' : 'onShellReady'

    const { pipe, abort } = renderToPipeableStream(
      <ServerRouter context={routerContext} url={request.url} />,
      {
        [readyOption]() {
          shellRendered = true
          const body = new PassThrough()
          const stream = createReadableStreamFromReadable(body)

          responseHeaders.set('Content-Type', 'text/html')

          resolve(
            new Response(stream, {
              headers: responseHeaders,
              status: responseStatusCode,
            }),
          )

          pipe(body)
        },
        onShellError(error: unknown) {
          reject(error)
        },
        onError(error: unknown) {
          responseStatusCode = 500
          // Loggear error en servidor
          if (shellRendered) {
            console.error(error)
          }
        },
      },
    )

    // Abortar si tarda mucho
    setTimeout(abort, streamTimeout + 1000)
  })
}
