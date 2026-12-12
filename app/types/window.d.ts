export {}

/**
 * Runtime environment configuration exposed to the browser as `window.ENV`
 * (inyectado por el loader raíz en app/root.tsx).
 *
 * Only NON-sensitive values belong here — secrets (SESSION_SECRET, tokens,
 * API_BASE_URL) stay server-side. All keys are optional so consumers must
 * handle the "not injected yet" case (see `getEnv`).
 */
export interface EnvConfig {
  ENVIRONMENT?: string
}

declare global {
  interface Window {
    // Non-optional so `keyof Window['ENV']` stays usable; `getEnv` still guards
    // against it being absent at runtime (it is injected by the server shell).
    ENV: EnvConfig
  }
}
