import { createFileRoute } from '@tanstack/react-router'
import { RecordForm } from '../features/records/RecordPages'

export const Route = createFileRoute('/_demo/receipts/edit/$id')({
  component: Page,
})

function Page() {
  const { id } = Route.useParams()
  return <RecordForm table="receipts" id={id} />
}
