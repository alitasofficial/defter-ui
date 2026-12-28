import { createFileRoute } from '@tanstack/react-router'
import { RecordForm } from '../features/records/RecordPages'

export const Route = createFileRoute('/_demo/bank-and-cash-accounts/edit/$id')({
  component: Page,
})

function Page() {
  const { id } = Route.useParams()
  return <RecordForm table="bank-and-cash-accounts" id={id} />
}
