import {
  createContext,
  RouterContextProvider,
  type MiddlewareFunction,
} from 'react-router'

/**
 * ============================================================
 * IP REAL DEL CLIENTE (para X-Forwarded-For hacia el backend)
 * ============================================================
 *
 * Todo pasa por el BFF, así que sin esto el backend vería una sola
 * IP (la del servidor de RR) y su rate limit se compartiría entre
 * todos los usuarios.
 *
 * Producción (server/server.js, Express):
 *   Express calcula `req.ip` según `trust proxy` (TRUST_PROXY, por
 *   defecto 1 salto = el reverse proxy) y lo pasa aquí con
 *   getLoadContext → createServerContext(). Un X-Forwarded-For que
 *   invente el navegador solo cuenta hasta donde lo permita
 *   TRUST_PROXY; nunca se reenvía tal cual.
 *
 * Dev (`react-router dev`, sin Express):
 *   No hay acceso al socket desde la Request, así que el plugin
 *   `client-ip` de vite.config.ts copia `req.socket.remoteAddress`
 *   a un header interno (borrando cualquier valor que mande el
 *   cliente) y clientIpMiddleware lo lee SOLO si el contexto no
 *   trae IP y NODE_ENV !== 'production'.
 * ============================================================
 */

export const clientIpContext = createContext<string | null>(null)

/** Header interno que escribe el plugin de Vite en dev. */
export const DEV_CLIENT_IP_HEADER = 'x-bff-dev-client-ip'

/** Quita el prefijo IPv4-mapeado de IPv6 (::ffff:1.2.3.4 → 1.2.3.4). */
export const normalizeIp = (ip: string | null | undefined): string | null => {
  const value = ip?.trim()
  if (!value) return null
  return value.startsWith('::ffff:') ? value.slice(7) : value
}

/** Lo llama server/server.js (getLoadContext) con `req.ip` de Express. */
export const createServerContext = ({
  clientIp,
}: {
  clientIp?: string | null
}) => {
  const context = new RouterContextProvider()
  context.set(clientIpContext, normalizeIp(clientIp))
  return context
}

/** Fallback de dev: toma la IP del header interno del plugin de Vite. */
export const clientIpMiddleware: MiddlewareFunction<Response> = ({
  request,
  context,
}) => {
  if (context.get(clientIpContext)) return
  if (process.env.NODE_ENV === 'production') return

  context.set(
    clientIpContext,
    normalizeIp(request.headers.get(DEV_CLIENT_IP_HEADER)),
  )
}

export const getClientIp = (
  context: Readonly<RouterContextProvider>,
): string | null => context.get(clientIpContext)
