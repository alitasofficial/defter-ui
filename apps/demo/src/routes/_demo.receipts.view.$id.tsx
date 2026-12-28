import { createFileRoute } from '@tanstack/react-router'
import { RecordPage } from '../features/records/RecordPages'

export const Route = createFileRoute('/_demo/receipts/view/$id')({
  component: Page,
})

function Page() {
  const { id } = Route.useParams()
  return <RecordPage table="receipts" id={id} />
}
