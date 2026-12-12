import { reactRouter } from '@react-router/dev/vite'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv, type Plugin } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  // Necesario para que los loaders/actions (SSR en dev) puedan leer las
  // variables del archivo .env.<mode> (API_BASE_URL, SESSION_SECRET, ...)
  Object.assign(process.env, env)

  /**
   * Solo dev: `react-router dev` no pasa por Express, así que no hay
   * req.ip. Este middleware copia la IP del socket a un header interno
   * (sobrescribiendo lo que mande el cliente) para que
   * clientIpMiddleware la use como X-Forwarded-For hacia el backend.
   * En dev no hay reverse proxy, así que la IP del socket es la real.
   */
  const devClientIpPlugin: Plugin = {
    name: 'dev-client-ip',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        req.headers['x-bff-dev-client-ip'] = req.socket.remoteAddress ?? ''
        next()
      })
    },
  }

  return {
    // Las llamadas del navegador a /api/* las atiende la resource route
    // app/routes/api.$.ts (BFF), igual en dev y en producción, así que ya
    // no se usa server.proxy de Vite.
    server: {
      port: 5173,
    },

    resolve: {
      // Soporte nativo de Vite 8 para los alias de tsconfig (~/*);
      // reemplaza al plugin vite-tsconfig-paths.
      tsconfigPaths: true,
    },

    plugins: [devClientIpPlugin, tailwindcss(), reactRouter()],
  }
})
