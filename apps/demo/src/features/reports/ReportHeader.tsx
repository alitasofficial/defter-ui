import { LinkButton, PageHeader } from '@defter/ui'
import { title } from '../../domain/navigation'

export function ReportHeader({ id }: { id: string }) {
  const ledger = id === 'transactions'
  const heading = ledger ? 'İşlemler' : title(id)
  return (
    <PageHeader
      title={heading}
      actions={
        <LinkButton href={ledger ? '/' : '/reports'} icon="arrow-left">
          {ledger ? 'Özet' : 'Raporlar'}
        </LinkButton>
      }
    />
  )
}
