import { createFileRoute } from '@tanstack/react-router'
import { RecordForm } from '../features/records/RecordPages'

export const Route = createFileRoute('/_demo/journal-entries/edit/$id')({
  component: Page,
})

function Page() {
  const { id } = Route.useParams()
  return <RecordForm table="journal-entries" id={id} />
}
