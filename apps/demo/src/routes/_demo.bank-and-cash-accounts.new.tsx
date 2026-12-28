import { createFileRoute } from '@tanstack/react-router'
import { RecordForm } from '../features/records/RecordPages'

export const Route = createFileRoute('/_demo/bank-and-cash-accounts/new')({
  component: () => <RecordForm table="bank-and-cash-accounts" />,
})
