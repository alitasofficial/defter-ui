import { createFileRoute } from '@tanstack/react-router'
import Register from '../features/records/Register'

export const Route = createFileRoute('/_demo/bank-and-cash-accounts/')({
  component: () => <Register table="bank-and-cash-accounts" />,
})
