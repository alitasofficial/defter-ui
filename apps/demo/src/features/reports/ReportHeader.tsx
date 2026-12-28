import { Button, LinkButton, PageHeader } from '@defter/ui'
import { csv } from '@defter/ui/utils'
import { title } from '../../domain/navigation'

export function ReportHeader({ id, grid }: { id: string; grid: unknown[][] }) {
  const ledger = id === 'transactions'
  const heading = ledger ? 'İşlemler' : title(id)
  return (
    <PageHeader
      title={heading}
      actions={
        <>
          <LinkButton href={ledger ? '/' : '/reports'} icon="arrow-left">
            {ledger ? 'Özet' : 'Raporlar'}
          </LinkButton>
          <Button icon="download" disabled={grid.length < 2} onClick={() => csv(heading, grid)}>
            CSV
          </Button>
          <Button icon="printer" disabled={grid.length < 2} onClick={() => window.print()}>
            Yazdır
          </Button>
        </>
      }
    />
  )
}
