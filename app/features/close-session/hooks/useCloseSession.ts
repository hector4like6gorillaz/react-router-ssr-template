import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { mapRoutes } from '~/shared/routes/routesMap'
import { useAppDispatch } from '~/store'
import { setUserInfo } from '~/store/reducers/userSlice'
import { persistConfig } from '~/store/persist.config'
import { clearPersistedState } from '~/store/persistence'

/** Tiempo que se muestra la pantalla de despedida antes de ir a /login. */
const REDIRECT_DELAY_MS = 2500

const useCloseSession = () => {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  // La cookie ya la borró la action del servidor; aquí solo se limpia el
  // estado en memoria del cliente (Redux y caché de TanStack Query).
  useEffect(() => {
    dispatch(setUserInfo(null))
    queryClient.clear()
    // El estado persistido (opt-in) es por navegador, no por usuario.
    clearPersistedState(persistConfig)
  }, [dispatch, queryClient])

  useEffect(() => {
    const timer = setTimeout(
      () => navigate(mapRoutes.login, { replace: true }),
      REDIRECT_DELAY_MS,
    )
    return () => clearTimeout(timer)
  }, [navigate])
}

export default useCloseSession
