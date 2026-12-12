import DasboardModule from '~/features/dashboard/pages/DasboardModule'

export function meta() {
  return [
    { title: 'Dashboard' },
    { name: 'Dashboard module', content: 'You are in the dashboard' },
  ]
}

export default function Pokemon() {
  return <DasboardModule />
}
