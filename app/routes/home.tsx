import HomeModule from '~/features/home/pages/HomeModule'

export function meta() {
  return [
    { title: 'Home' },
    { name: 'Home module', content: 'Este es el home' },
  ]
}

export default function Home() {
  return <HomeModule />
}
