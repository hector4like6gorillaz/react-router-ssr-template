import { Spin } from 'antd'
import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import logo from '~/assets/logos/remix.png'
import useCommonFunctions from '~/shared/hooks/useCommonFunctions'
import { mapRoutes } from '~/shared/routes/routesMap'
import { useAppDispatch } from '~/store'
import { setUserInfo } from '~/store/reducers/userSlice'
import { persistConfig } from '~/store/persist.config'
import { clearPersistedState } from '~/store/persistence'

const CloseSessionModule = () => {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()

  useCommonFunctions({
    redirect: true,
    path: mapRoutes.login,
    delay: 2500,
  })

  // La cookie ya la borró la action del servidor; aquí solo se limpia el
  // estado en memoria del cliente (Redux y caché de TanStack Query).
  useEffect(() => {
    dispatch(setUserInfo(null))
    queryClient.clear()
    // El estado persistido (opt-in) es por navegador, no por usuario.
    clearPersistedState(persistConfig)
  }, [dispatch, queryClient])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-linear-to-br from-background to-primary-100">
      <div className="flex flex-col items-center gap-6 w-full max-w-xs px-6">
        <div className="w-20 h-20 rounded-2xl bg-primary flex items-center justify-center shadow-lg animate-pulse">
          <img src={logo} className="h-10" />
        </div>
        <div className="text-center">
          <h1 className="text-lg font-semibold text-text">Cerrando sesión</h1>
          <p className="text-sm text-black-300 mt-1">
            Estamos finalizando tu sesión de forma segura...
          </p>
        </div>
        <Spin />
        <p className="text-xs text-black-300 text-center">
          Serás redirigido en unos segundos
        </p>
      </div>
    </div>
  )
}

export default CloseSessionModule
