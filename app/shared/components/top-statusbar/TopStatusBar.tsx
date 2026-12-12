import { useLocation } from 'react-router'
import { mapRoutes } from '~/shared/routes/routesMap'

// Título de la barra superior por ruta privada (agrega aquí las nuevas).
const TITLES: Record<string, string> = {
  [mapRoutes.home]: 'Inicio',
  [mapRoutes.dashboard]: 'Dashboard',
}

const TopStatusBar = () => {
  const { pathname } = useLocation()
  const title = TITLES[pathname] ?? ''

  return (
    <div className="flex flex-col items-center">
      <div className="w-full px-spacing-2-r py-spacing-1-r h-20 flex items-center justify-between">
        <p className="text-2xl font-AktivBold!">{title}</p>
      </div>
      <div className="border-b border-b-black-100 w-[98%]"></div>
    </div>
  )
}

export default TopStatusBar
