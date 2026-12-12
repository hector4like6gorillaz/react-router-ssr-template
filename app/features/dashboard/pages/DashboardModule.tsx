import { useAppSelector } from '~/store'

const DashboardModule = () => {
  const userName = useAppSelector(
    (state) => state.user.userInfo?.nombre_usuario,
  )

  return (
    <div className="h-full overflow-auto p-6">
      <h1 className="text-2xl font-semibold text-text">
        Bienvenido{userName ? `, ${userName}` : ''}
      </h1>
      <p className="mt-1 text-sm text-black-300">
        Este es el dashboard. Todavía no hay contenido.
      </p>
    </div>
  )
}

export default DashboardModule
