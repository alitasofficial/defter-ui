import { createFileRoute } from '@tanstack/react-router'
import { RecordPage } from '../features/records/RecordPages'

export const Route = createFileRoute('/_demo/inventory-items/view/$id')({
  component: Page,
})

function Page() {
  const { id } = Route.useParams()
  return <RecordPage table="inventory-items" id={id} />
}
