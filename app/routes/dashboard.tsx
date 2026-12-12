import DashboardModule from '~/features/dashboard/pages/DashboardModule'

export function meta() {
  return [
    { title: 'Dashboard' },
    { name: 'Dashboard module', content: 'Dashboard de la aplicación' },
  ]
}

export default function Dashboard() {
  return <DashboardModule />
}
