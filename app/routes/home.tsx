import HomeModule from '~/features/home/pages/HomeModule'

export function meta() {
  return [
    { title: 'Inicio' },
    { name: 'Home module', content: 'Página de inicio' },
  ]
}

export default function Home() {
  return <HomeModule />
}
