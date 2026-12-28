import { createFileRoute } from '@tanstack/react-router'
import { NewPaper } from '../features/records/RecordPages'

export const Route = createFileRoute('/_demo/papers/out')({
  component: () => <NewPaper outgoing />,
})
