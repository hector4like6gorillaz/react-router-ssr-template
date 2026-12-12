import { mapRoutes } from '~/shared/routes/routesMap'
import type { AuthProvider, PublicLoginConfig } from './auth.types'

/**
 * ============================================================
 * VARIABLES DE ENTORNO DE AUTH (solo servidor)
 * ============================================================
 *
 * AUTH_LOGIN_MODE decide qué métodos de login están habilitados.
 * La UI solo muestra esos métodos y la action de /login RECHAZA
 * cualquier otro (ver app/routes/login.tsx).
 *
 * Un valor inválido es un ERROR al arrancar (no se cae a un valor
 * por defecto): si alguien escribe mal el modo, caer a "5" podría
 * habilitar login con contraseña en una app que no lo quería.
 * Solo cuando la variable está vacía o no existe se usa el 5.
 * ============================================================
 */

export const LOGIN_MODES: Readonly<Record<number, readonly AuthProvider[]>> = {
  1: ['password', 'google', 'microsoft'],
  2: ['google', 'microsoft'],
  3: ['password', 'google'],
  4: ['password', 'microsoft'],
  5: ['password'],
  6: ['google'],
  7: ['microsoft'],
}

export const DEFAULT_LOGIN_MODE = 5

/** Valor de ejemplo de env.example: prohibido en producción. */
export const EXAMPLE_SESSION_SECRET =
  'cambia-esta-clave-genera-una-con-openssl-rand-base64-32'

const MIN_SECRET_LENGTH = 32

export class ServerEnvError extends Error {
  constructor(message: string) {
    super(`[env] ${message}`)
    this.name = 'ServerEnvError'
  }
}

const isProduction = () => process.env.NODE_ENV === 'production'

export const parseLoginMode = (raw: string | undefined): number => {
  const value = raw?.trim()
  if (!value) return DEFAULT_LOGIN_MODE

  const mode = Number(value)
  if (!Number.isInteger(mode) || !(mode in LOGIN_MODES)) {
    throw new ServerEnvError(
      `AUTH_LOGIN_MODE="${value}" no es válido. Valores permitidos: ` +
        Object.entries(LOGIN_MODES)
          .map(([key, providers]) => `${key}=${providers.join('+')}`)
          .join(', '),
    )
  }
  return mode
}

/** Secretos de la cookie de sesión ("nuevo,anterior" para rotar). */
export const getSessionSecrets = (): string[] => {
  const secrets = (process.env.SESSION_SECRET || '')
    .split(',')
    .map((secret) => secret.trim())
    .filter(Boolean)

  if (
    secrets.length === 0 ||
    secrets.some((secret) => secret.length < MIN_SECRET_LENGTH)
  ) {
    throw new ServerEnvError(
      `SESSION_SECRET no está definido o tiene menos de ${MIN_SECRET_LENGTH} caracteres. ` +
        'Genera uno con: openssl rand -base64 32',
    )
  }

  if (secrets.includes(EXAMPLE_SESSION_SECRET)) {
    if (isProduction()) {
      throw new ServerEnvError(
        'SESSION_SECRET usa el valor de ejemplo de env.example. ' +
          'Genera uno real con: openssl rand -base64 32',
      )
    }
    console.warn(
      '⚠️  [env] SESSION_SECRET usa el valor de ejemplo; no lo uses fuera de desarrollo.',
    )
  }

  return secrets
}

/**
 * SESSION_COOKIE_SECURE: 'auto' (defecto) = Secure solo con
 * NODE_ENV=production; 'true'/'false' lo fuerzan. 'false' en producción
 * solo tiene sentido en una red local por HTTP: en internet SIEMPRE HTTPS.
 */
export const getSessionCookieSecure = (): boolean => {
  const value = (process.env.SESSION_COOKIE_SECURE || 'auto')
    .trim()
    .toLowerCase()
  if (value === 'auto') return isProduction()
  if (value === 'true') return true
  if (value === 'false') return false
  throw new ServerEnvError(
    `SESSION_COOKIE_SECURE="${value}" no es válido. Usa auto, true o false.`,
  )
}

const required = (name: string, provider: string): string => {
  const value = process.env[name]?.trim()
  if (!value) {
    throw new ServerEnvError(
      `${name} es obligatorio porque AUTH_LOGIN_MODE habilita ${provider}.`,
    )
  }
  return value
}

interface AuthSettings {
  mode: number
  providers: readonly AuthProvider[]
  google: { clientId: string } | null
  microsoft: {
    clientId: string
    authority: string
    /** null → se deriva del origen de la petición (<origen>/auth/redirect). */
    redirectUri: string | null
  } | null
}

let cachedSettings: AuthSettings | null = null

export const getAuthSettings = (): AuthSettings => {
  if (cachedSettings) return cachedSettings

  const mode = parseLoginMode(process.env.AUTH_LOGIN_MODE)
  const providers = LOGIN_MODES[mode]

  const google = providers.includes('google')
    ? { clientId: required('GOOGLE_CLIENT_ID', 'Google') }
    : null

  let microsoft: AuthSettings['microsoft'] = null
  if (providers.includes('microsoft')) {
    const clientId = required('AZURE_CLIENT_ID', 'Microsoft')
    const tenantId = process.env.AZURE_TENANT_ID?.trim() || ''
    const jwksUrl = process.env.AZURE_JWKS_URL?.trim() || ''

    let authority = ''
    if (jwksUrl) authority = jwksUrl.replace('<TENANT_ID>', tenantId)
    else if (tenantId)
      authority = `https://login.microsoftonline.com/${tenantId}`

    if (!authority) {
      throw new ServerEnvError(
        'AZURE_TENANT_ID (o AZURE_JWKS_URL) es obligatorio porque AUTH_LOGIN_MODE habilita Microsoft.',
      )
    }

    microsoft = {
      clientId,
      authority,
      redirectUri: process.env.AZURE_REDIRECT_URI?.trim() || null,
    }
  }

  cachedSettings = { mode, providers, google, microsoft }
  return cachedSettings
}

export const isProviderEnabled = (provider: AuthProvider) =>
  getAuthSettings().providers.includes(provider)

/** Configuración pública para la UI de login (sin secretos). */
export const getPublicLoginConfig = (request: Request): PublicLoginConfig => {
  const { mode, providers, google, microsoft } = getAuthSettings()

  return {
    mode,
    providers: [...providers],
    google,
    microsoft: microsoft
      ? {
          clientId: microsoft.clientId,
          authority: microsoft.authority,
          redirectUri:
            microsoft.redirectUri ??
            new URL(mapRoutes.msalRedirect, request.url).href,
        }
      : null,
  }
}

/**
 * Valida todo al arrancar (lo llama app/entry.server.tsx al cargarse el
 * build). Lanza ServerEnvError con un mensaje claro si algo falta.
 */
export const validateServerEnv = () => {
  getSessionSecrets()
  if (!getSessionCookieSecure() && isProduction()) {
    console.warn(
      '⚠️  [env] SESSION_COOKIE_SECURE=false con NODE_ENV=production: la cookie de sesión ' +
        'viaja sin Secure (HTTP). Úsalo solo en una red local de pruebas; en internet usa HTTPS.',
    )
  }
  const { mode, providers } = getAuthSettings()
  console.log(`🔐 AUTH_LOGIN_MODE=${mode} (${providers.join(' + ')})`)
}
