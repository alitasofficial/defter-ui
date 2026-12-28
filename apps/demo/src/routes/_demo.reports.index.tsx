import { createFileRoute } from '@tanstack/react-router'
import Reports from '../features/reports/Reports'

export const Route = createFileRoute('/_demo/reports/')({
  component: Reports,
})
