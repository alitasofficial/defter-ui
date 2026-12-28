import { createFileRoute } from '@tanstack/react-router'
import { RecordForm } from '../features/records/RecordPages'

export const Route = createFileRoute('/_demo/contact-moves/new')({
  component: () => <RecordForm table="contact-moves" />,
})
