import { useCallback, useMemo, useState } from 'react'
import {
  useActionData,
  useLoaderData,
  useNavigation,
  useSubmit,
} from 'react-router'

import type {
  LoginActionData,
  PublicLoginConfig,
} from '~/shared/auth/auth.types'
import { mapRoutes } from '~/shared/routes/routesMap'
import useGoogleSignIn from './useGoogleSignIn'

const useLogin = () => {
  // Métodos habilitados por AUTH_LOGIN_MODE (loader de app/routes/login.tsx).
  const config = useLoaderData<PublicLoginConfig>()
  const actionData = useActionData<LoginActionData>()
  const navigation = useNavigation()
  const submit = useSubmit()
  const [msalLoading, setMsalLoading] = useState(false)
  const [providerError, setProviderError] = useState<string | null>(null)

  const enabled = useMemo(
    () => ({
      password: config.providers.includes('password'),
      google: config.providers.includes('google'),
      microsoft: config.providers.includes('microsoft'),
    }),
    [config.providers],
  )

  /** Google/Microsoft: el ID token va a la misma action que el formulario. */
  const submitIdToken = useCallback(
    (intent: 'google' | 'microsoft', idToken: string) => {
      setProviderError(null)
      submit(
        { intent, idToken },
        { method: 'post', action: mapRoutes.login, replace: true },
      )
    },
    [submit],
  )

  const onGoogleCredential = useCallback(
    (idToken: string) => submitIdToken('google', idToken),
    [submitIdToken],
  )

  const google = useGoogleSignIn({
    clientId: enabled.google ? (config.google?.clientId ?? null) : null,
    onCredential: onGoogleCredential,
  })

  const loginMicrosoft = useCallback(async () => {
    if (!config.microsoft) return
    setMsalLoading(true)
    setProviderError(null)
    try {
      // Carga diferida: MSAL no entra al bundle si Microsoft no se usa.
      const { getMsalInstance } = await import('~/configs/msal.service')
      const msal = await getMsalInstance(config.microsoft)

      const response = await msal.loginPopup({
        scopes: ['openid', 'profile', 'email'],
        prompt: 'select_account',
      })

      // El idToken solo se usa para el intercambio; no se deja en el
      // storage del navegador (MSAL lo cachea en sessionStorage).
      const idToken = response.idToken
      await msal.clearCache()

      submitIdToken('microsoft', idToken)
    } catch (err) {
      console.error('Error login Microsoft:', err)
      setProviderError('No se pudo iniciar sesión con Microsoft.')
    } finally {
      setMsalLoading(false)
    }
  }, [config.microsoft, submitIdToken])

  const submitting =
    navigation.state !== 'idle' && navigation.formMethod === 'POST'

  return {
    enabled,
    loading: submitting || msalLoading,
    error: providerError ?? google.error ?? actionData?.error ?? null,
    lastEmail: actionData?.email ?? '',
    googleButtonRef: google.buttonRef,
    loginMicrosoft,
  }
}

export default useLogin
