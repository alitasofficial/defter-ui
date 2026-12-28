import { createFileRoute } from '@tanstack/react-router'
import Papers from '../features/operations/Papers'

export const Route = createFileRoute('/_demo/papers/')({
  component: Papers,
})
