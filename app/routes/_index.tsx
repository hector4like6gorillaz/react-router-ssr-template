// app/routes/_index.tsx
import { redirect } from 'react-router' // O de @remix-run/node si usas adaptador
import { mapRoutes } from '~/shared/routes/routesMap'

export const loader = async () => {
  return redirect(mapRoutes.home)
}

// Un componente vacío, nunca se verá porque el loader redirecciona antes
export default function Index() {
  return null
}
