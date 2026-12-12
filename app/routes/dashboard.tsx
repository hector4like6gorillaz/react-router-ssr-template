import DasboardModule from '~/features/dashboard/pages/DasboardModule'

export function meta() {
  return [
    { title: 'Dashboard' },
    { name: 'Dashboard module', content: 'Dashboard de la aplicación' },
  ]
}

export default function Dashboard() {
  return <DasboardModule />
}
