import { createFileRoute } from '@tanstack/react-router'
import Summary from '../features/pages/Summary'

export const Route = createFileRoute('/_demo/period')({
  component: Summary,
})
