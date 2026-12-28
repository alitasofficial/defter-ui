import { createFileRoute } from '@tanstack/react-router'
import Library from '../catalog/Library'

export const Route = createFileRoute('/components/')({
  head: () => ({ meta: [{ title: 'Komponentler · Defter UI' }] }),
  component: () => <Library />,
})
