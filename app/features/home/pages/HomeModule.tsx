import { useAppSelector } from '~/store'

const HomeModule = () => {
  const userName = useAppSelector(
    (state) => state.user.userInfo?.nombre_usuario,
  )

  return (
    <div className="h-full overflow-auto p-6">
      <h1 className="text-2xl font-semibold text-text">
        Bienvenido{userName ? `, ${userName}` : ''}
      </h1>
      <p className="mt-1 text-sm text-black-300">
        Esta es la página de inicio. Agrega aquí el contenido de tu aplicación.
      </p>
    </div>
  )
}

export default HomeModule
