import { data, redirect } from 'react-router'
import LoginModule from '~/features/login/pages/LoginModule'
import type { LoginCredentials } from '~/shared/auth/auth.config.server'
import {
  getPublicLoginConfig,
  isProviderEnabled,
} from '~/shared/auth/auth.env.server'
import { isAuthProvider } from '~/shared/auth/auth.types'
import { LoginError, loginWithCredentials } from '~/shared/auth/backend.server'
import { mapRoutes } from '~/shared/routes/routesMap'

import type { Route } from './+types/login'

export function meta() {
  return [
    { title: 'Login' },
    { name: 'Login module', content: 'Puedes iniciar sesión aqui' },
  ]
}

/** Métodos habilitados por AUTH_LOGIN_MODE (sin secretos). */
export function loader({ request }: Route.LoaderArgs) {
  return getPublicLoginConfig(request)
}

// Validación básica (la real la hace el backend); sin regex para evitar ReDoS.
const isValidEmail = (email: string) => {
  if (email.length > 254 || /\s/.test(email)) return false
  const at = email.indexOf('@')
  if (at < 1 || at !== email.lastIndexOf('@')) return false
  const domain = email.slice(at + 1)
  const dot = domain.lastIndexOf('.')
  return dot > 0 && dot < domain.length - 1
}
const MAX_FIELD_LENGTH = 4096

const readField = (form: FormData, name: string) => {
  const value = form.get(name)
  return typeof value === 'string' && value.length <= MAX_FIELD_LENGTH
    ? value
    : ''
}

/**
 * Un único endpoint de login para los tres proveedores (`intent`).
 * El servidor RECHAZA los proveedores deshabilitados aunque alguien
 * construya la petición a mano: ocultar botones no es suficiente.
 *
 * El éxito guarda access/refresh token en la cookie httpOnly y
 * redirige; el navegador nunca ve los tokens del backend.
 */
export async function action({ request, context }: Route.ActionArgs) {
  const form = await request.formData()
  const intent = form.get('intent')

  if (!isAuthProvider(intent)) {
    return data(
      { error: 'Método de inicio de sesión no válido.' },
      { status: 400 },
    )
  }

  if (!isProviderEnabled(intent)) {
    return data(
      { error: 'Este método de inicio de sesión no está habilitado.' },
      { status: 403 },
    )
  }

  let credentials: LoginCredentials

  if (intent === 'password') {
    const email = readField(form, 'email').trim().toLowerCase()
    const password = readField(form, 'password')

    if (!isValidEmail(email) || password.length === 0) {
      return data(
        { error: 'Ingresa un correo válido y tu contraseña.', email },
        { status: 400 },
      )
    }
    credentials = { provider: 'password', email, password }
  } else {
    const idToken = readField(form, 'idToken')
    if (!idToken) {
      return data(
        { error: 'Falta la credencial del proveedor.' },
        { status: 400 },
      )
    }
    credentials = { provider: intent, idToken }
  }

  try {
    await loginWithCredentials(context, credentials)
  } catch (error) {
    const email =
      credentials.provider === 'password' ? credentials.email : undefined
    if (error instanceof LoginError) {
      return data({ error: error.message, email }, { status: error.status })
    }
    console.error('[login] Error inesperado', error)
    return data(
      { error: 'Error al procesar el inicio de sesión.', email },
      { status: 502 },
    )
  }

  return redirect(mapRoutes.dashboard)
}

export default function Login() {
  return <LoginModule />
}
