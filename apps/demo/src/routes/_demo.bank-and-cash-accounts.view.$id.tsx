import { createFileRoute } from '@tanstack/react-router'
import { RecordPage } from '../features/records/RecordPages'

export const Route = createFileRoute('/_demo/bank-and-cash-accounts/view/$id')({
  component: Page,
})

function Page() {
  const { id } = Route.useParams()
  return <RecordPage table="bank-and-cash-accounts" id={id} />
}
