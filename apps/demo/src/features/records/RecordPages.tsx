import { EmptyState, LinkButton } from '@defter/ui'
import { useDemo } from '../../app/Demo'
import { advanced, demoUrl } from '../../domain/navigation'
import DocumentEditor from '../documents/DocumentEditor'
import Papers from '../operations/Papers'
import ContactMoves from '../operations/ContactMoves'
import RecordDetail from './RecordDetail'
import SimpleForm from './SimpleForm'

function Missing({ table }: { table: string }) {
  return (
    <EmptyState
      title="Bu kayıt bulunamadı."
      action={<LinkButton href={demoUrl(table)}>Listeye dön</LinkButton>}
    />
  )
}

export function RecordPage({ table, id }: { table: string; id: string }) {
  const row = useDemo().get(table, id)
  if (!row) return <Missing table={table} />
  if (table === 'papers') return <Papers record={row} />
  return <RecordDetail table={table} row={row} />
}

export function RecordForm({ table, id }: { table: string; id?: string }) {
  const { draft, get } = useDemo()
  const row = id ? get(table, id) : undefined
  if (id && !row) return <Missing table={table} />
  if (table === 'papers') return <Papers record={row} />
  if (row?.paperIds) return <RecordDetail table={table} row={row} />
  if (table === 'contact-moves') return <ContactMoves record={row} />
  if (advanced.includes(table)) return <DocumentEditor table={table} record={row ?? draft} />
  return <SimpleForm table={table} record={row ?? draft} />
}

export function NewPaper({ outgoing = false }: { outgoing?: boolean }) {
  const { draft } = useDemo()
  return (
    <DocumentEditor
      table={outgoing ? 'payments' : 'receipts'}
      record={{ paperMode: 'Çek', ...draft, fromPapers: true }}
    />
  )
}
