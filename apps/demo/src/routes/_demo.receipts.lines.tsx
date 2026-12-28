import { createFileRoute } from '@tanstack/react-router'
import { LineList } from '../features/records/Register'

export const Route = createFileRoute('/_demo/receipts/lines')({
  component: () => <LineList table="receipts" />,
})
