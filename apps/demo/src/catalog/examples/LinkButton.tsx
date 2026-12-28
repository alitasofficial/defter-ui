import { LinkButton, Stack } from '@defter/ui'

export default function Example() {
  return (
    <Stack variant="actions">
      <LinkButton href="/sales-invoices" icon="file-text">
        Satış faturaları
      </LinkButton>
      <LinkButton href="/sales-invoices/new" icon="plus" variant="primary">
        Yeni fatura
      </LinkButton>
    </Stack>
  )
}
