import { EmptyState, LinkButton } from '@defter/ui'

export default function Example() {
  return (
    <EmptyState
      icon="file-text"
      title="Henüz kayıt yok"
      action={
        <LinkButton href="/sales-invoices/new" icon="plus">
          Yeni fatura
        </LinkButton>
      }
    />
  )
}
