import { createFileRoute } from '@tanstack/react-router'
import Register from '../features/records/Register'

export const Route = createFileRoute('/_demo/receipts/')({
  component: () => <Register table="receipts" />,
})
