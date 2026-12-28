import { createFileRoute } from '@tanstack/react-router'
import { RecordForm } from '../features/records/RecordPages'

export const Route = createFileRoute('/_demo/sales-invoices/new')({
  component: () => <RecordForm table="sales-invoices" />,
})
