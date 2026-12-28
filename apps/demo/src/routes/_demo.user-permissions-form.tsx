import { createFileRoute } from '@tanstack/react-router'
import Admin from '../features/pages/Admin'

export const Route = createFileRoute('/_demo/user-permissions-form')({
  component: Admin,
})
