import { createFileRoute } from '@tanstack/react-router'
import { RecordForm } from '../features/records/RecordPages'

export const Route = createFileRoute('/_demo/inventory-items/new')({
  component: () => <RecordForm table="inventory-items" />,
})
