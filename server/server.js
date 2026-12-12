import { createRequestHandler } from '@react-router/express'
import compression from 'compression'
import express from 'express'
import morgan from 'morgan'

import './config/env.js'

import { serverBuildPath } from './config/paths.js'

import accessRoute from './routes/access.route.js'

import staticMiddleware from './middleware/static.middleware.js'

// ============================================================
// EXPRESS
// ============================================================

const app = express()

app.use(compression())

app.disable('x-powered-by')

// TRUST_PROXY: cuántos proxies delante de Express son de confianza.
// Por defecto 1 salto (el reverse proxy, p. ej. nginx o Cloud Run).
// Afecta a:
//  - req.ip: la IP real del cliente que se envía al backend como
//    X-Forwarded-For (solo se confía en las últimas N entradas del
//    X-Forwarded-For entrante; lo que invente el navegador más a la
//    izquierda se ignora).
//  - req.protocol: sin esto, detrás de un proxy TLS React Router vería
//    http:// y su verificación CSRF de origen en las actions fallaría.
// Valores: número de saltos (0 = sin proxy, se usa la IP del socket),
// lista de IPs/subredes ("loopback, 10.0.0.0/8"). "true" confía en
// TODO el X-Forwarded-For (falsificable): no usarlo.
const parseTrustProxy = (raw) => {
  const value = (raw ?? '').trim()

  if (value === '') return 1

  if (/^\d+$/.test(value)) return Number(value)

  if (value === 'false') return false

  if (value === 'true') {
    console.warn(
      '⚠️  TRUST_PROXY=true confía en cualquier X-Forwarded-For (el cliente puede falsear su IP). Usa un número de saltos.',
    )

    return true
  }

  return value
}

const trustProxy = parseTrustProxy(process.env.TRUST_PROXY)

app.set('trust proxy', trustProxy)

console.log(`🔎 TRUST_PROXY: ${JSON.stringify(trustProxy)}`)

// ============================================================
// INTERNAL ROUTES
// ============================================================

app.use('/internal', accessRoute)

// ============================================================
// API (BFF)
// ============================================================
//
// /api/* ya no usa http-proxy-middleware: lo atiende la resource
// route app/routes/api.$.ts dentro de React Router, que inyecta el
// Bearer desde la cookie de sesión httpOnly (mismo código en dev y
// en producción). API_BASE_URL nunca se entrega al navegador.
// ============================================================

// ============================================================
// STATIC FILES
// ============================================================

staticMiddleware(app)

// ============================================================
// LOGGING
// ============================================================

app.use(morgan('tiny'))

// ============================================================
// REACT ROUTER SSR
// ============================================================

// El build se importa al ARRANCAR (no en la primera petición): al
// cargarse, app/entry.server.tsx valida las variables de entorno
// (SESSION_SECRET, AUTH_LOGIN_MODE, GOOGLE_*/AZURE_* según el modo)
// y si algo está mal el proceso termina con un error claro.
let build

try {
  build = await import(serverBuildPath)
} catch (error) {
  console.error(`❌ No se pudo iniciar: ${error?.message ?? error}`)

  process.exit(1)
}

app.use(
  createRequestHandler({
    build,
    // Pasa la IP real (calculada por Express según TRUST_PROXY) al
    // contexto de React Router; ver app/shared/auth/client-ip.server.ts.
    getLoadContext: (req) =>
      build.entry.module.createServerContext({ clientIp: req.ip }),
  }),
)

// ============================================================
// START SERVER
// ============================================================

const port = process.env.PORT || 5173

app.listen(port, '0.0.0.0', () => {
  console.log(`✅ Express server listening on http://0.0.0.0:${port}`)

  console.log(`📂 Sirviendo estáticos desde: ${process.cwd()}`)
})
