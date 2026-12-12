import { data } from 'react-router'
import NotFoundPage from '~/features/404/NotFound'

// Responde con status 404 real (antes devolvía 200).
export const loader = () => data(null, { status: 404 })

export function meta() {
  return [
    { title: '404' },
    { name: '404 not found', content: 'Not found page' },
  ]
}

export default function NotFound() {
  return <NotFoundPage />
}
