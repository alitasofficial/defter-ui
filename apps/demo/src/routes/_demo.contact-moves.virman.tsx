import { createFileRoute } from '@tanstack/react-router'
import ContactMoves from '../features/operations/ContactMoves'

export const Route = createFileRoute('/_demo/contact-moves/virman')({
  component: ContactMoves,
})
