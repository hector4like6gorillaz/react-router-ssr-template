import dotenv from 'dotenv'
import fs from 'fs'

// ============================================================
// ENVIRONMENT
// ============================================================

const runtimeEnv = process.env.APP_ENV || 'dev'

const envFiles = {
  dev: '.env.dev',
  qa: '.env.qa',
  prod: '.env.prod',
  workspace: '.env.workspace',
  localdev: '.env.localdev',
}

// ============================================================
// LOGGING HELPERS
// ============================================================

const maskValue = (value, visibleStart = 6, visibleEnd = 4) => {
  if (!value) {
    return 'MISSING'
  }

  if (value.length <= visibleStart + visibleEnd) {
    return '*'.repeat(value.length)
  }

  return `${value.slice(0, visibleStart)}...${value.slice(-visibleEnd)}`
}

// ============================================================
// LOAD ENVIRONMENT
// ============================================================

const loadEnvironment = () => {
  if (fs.existsSync('/secrets/.env')) {
    console.log('🔒 Cargando variables desde Secret Manager')

    dotenv.config({
      path: '/secrets/.env',
    })

    return
  }

  const envFile = envFiles[runtimeEnv] || '.env'

  console.log(`📄 Entorno: ${runtimeEnv}`)
  console.log(`📄 Cargando variables desde ${envFile}`)

  dotenv.config({
    path: envFile,
  })
}

// ============================================================
// LOAD
// ============================================================

loadEnvironment()

// ============================================================
// SAFE DIAGNOSTICS
// ============================================================
//
// API_BASE_URL:
//   Se muestra parcialmente para poder identificar qué
//   configuración está cargada sin revelar la URL completa.
//
// SESSION_SECRET:
//   Nunca mostramos ningún fragmento.
// ============================================================

console.log('🔎 API_BASE_URL:', maskValue(process.env.API_BASE_URL))

console.log(
  '🔐 SESSION_SECRET:',
  process.env.SESSION_SECRET ? 'LOADED' : 'MISSING',
)

// ============================================================
// EXPORTS
// ============================================================

export { runtimeEnv, maskValue }
