import { createFileRoute } from '@tanstack/react-router'
import { RecordForm } from '../features/records/RecordPages'

export const Route = createFileRoute('/_demo/journal-entries/new')({
  component: () => <RecordForm table="journal-entries" />,
})
