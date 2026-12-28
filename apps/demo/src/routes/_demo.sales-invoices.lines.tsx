import { createFileRoute } from '@tanstack/react-router'
import { LineList } from '../features/records/Register'

export const Route = createFileRoute('/_demo/sales-invoices/lines')({
  component: () => <LineList table="sales-invoices" />,
})
