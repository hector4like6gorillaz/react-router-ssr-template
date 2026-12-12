import { memo, useCallback, useState } from 'react'
import type { IconType } from 'react-icons'
import { FaHouse, FaPowerOff, FaRegCopy } from 'react-icons/fa6'
import { useLocation, useNavigate } from 'react-router'

import CloseSessionModal from './CloseSessionModal'
import MenuIcon from './MenuIcon'
import logo from '~/assets/logos/remix.png'
import { useAppSelector } from '~/store'
import { obtenerIniciales } from '~/shared/utils/words-utilities'
import { mapRoutes } from '~/shared/routes/routesMap'

interface IMenuItem {
  path: string
  label: string
  Icon: IconType
}

// Entradas del menú lateral. El ítem activo se calcula comparando su
// `path` con el pathname actual (no por posición en la lista).
const MENU_ITEMS: IMenuItem[] = [
  { path: mapRoutes.home, label: 'Inicio', Icon: FaHouse },
  { path: mapRoutes.dashboard, label: 'Dashboard', Icon: FaRegCopy },
]

const LateralMenu = () => {
  const { userInfo } = useAppSelector((state) => state.user)
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [closeSessionModal, setCloseSessionModal] = useState(false)

  const initials = obtenerIniciales(userInfo?.nombre_usuario || '')
  const openCloseSession = useCallback(() => setCloseSessionModal(true), [])
  const closeCloseSession = useCallback(() => setCloseSessionModal(false), [])

  return (
    <aside className="w-89.5 h-screen bg-white border-r border-gray-200 flex flex-col justify-between font-sans">
      <CloseSessionModal
        open={closeSessionModal}
        closeModal={closeCloseSession}
      />
      <div>
        <div className="h-20 flex items-center px-6 border-b border-gray-100">
          <img className="w-16 h-auto" src={logo} alt="Logo" />
        </div>

        <nav className="flex flex-col gap-1 p-4 mt-2">
          {MENU_ITEMS.map(({ path, label, Icon }) => (
            <MenuIcon
              key={path}
              onClick={() => navigate(path)}
              selected={pathname === path}
              Icon={Icon}
              label={label}
            />
          ))}

          <MenuIcon
            onClick={openCloseSession}
            selected={false}
            Icon={FaPowerOff}
            label="Cerrar sesión"
          />
        </nav>
      </div>

      <div className="p-4 border-t border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full overflow-hidden border border-gray-200 bg-primary flex items-center justify-center">
            <p className="text-white">{initials}</p>
          </div>

          <div className="flex flex-col">
            <span className="text-sm font-bold text-gray-900 leading-none">
              {userInfo?.nombre_usuario}
            </span>

            <span className="text-xs text-gray-500 mt-1">
              {userInfo?.area_name}
            </span>
          </div>
        </div>
      </div>
    </aside>
  )
}

export default memo(LateralMenu)
