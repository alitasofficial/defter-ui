import { createFileRoute } from '@tanstack/react-router'
import { LineList } from '../features/records/Register'

export const Route = createFileRoute('/_demo/journal-entries/lines')({
  component: () => <LineList table="journal-entries" />,
})
