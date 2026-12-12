import { Outlet } from 'react-router'
import LateralMenu from '~/shared/components/menu-lateral/LateralMenu'
import TopStatusBar from '~/shared/components/top-statusbar/TopStatusBar'

const MainLayout = () => {
  return (
    <div className={`flex relative h-dvh`}>
      <LateralMenu />
      <div className="w-full h-full relative flex flex-col">
        <TopStatusBar />
        <div className="flex-1 min-h-0 overflow-hidden">
          <Outlet />
        </div>
      </div>
    </div>
  )
}

export default MainLayout
