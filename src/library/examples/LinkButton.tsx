import { LinkButton } from '../../components'

export default function Example() {
  return (
    <div className="actions">
      <LinkButton href="/#sales-invoices" icon="file-text">
        Satış faturaları
      </LinkButton>
      <LinkButton href="/#sales-invoices/new" icon="plus" variant="primary">
        Yeni fatura
      </LinkButton>
    </div>
  )
}
