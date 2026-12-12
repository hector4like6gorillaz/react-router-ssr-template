import { Spin } from 'antd'
import logo from '~/assets/logos/remix.png'
import useCloseSession from '../hooks/useCloseSession'

const CloseSessionModule = () => {
  useCloseSession()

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
