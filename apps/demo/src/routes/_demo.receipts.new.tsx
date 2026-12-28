import { createFileRoute } from '@tanstack/react-router'
import { RecordForm } from '../features/records/RecordPages'

export const Route = createFileRoute('/_demo/receipts/new')({
  component: () => <RecordForm table="receipts" />,
})
