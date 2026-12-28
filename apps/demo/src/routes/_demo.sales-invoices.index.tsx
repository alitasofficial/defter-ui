import { createFileRoute } from '@tanstack/react-router'
import Register from '../features/records/Register'

export const Route = createFileRoute('/_demo/sales-invoices/')({
  component: () => <Register table="sales-invoices" />,
})
