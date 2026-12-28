import type { Model } from '../../domain/model'
import type { Row } from '../../domain/types'
import { accountTable, single } from '../../domain/navigation'
import { today } from '../../domain/values'

export function duplicate(table: string, row: Row, m: Model): Partial<Row> {
  const copy: Partial<Row> = structuredClone(row)
  delete copy.id
  delete copy.source
  delete copy.invoice
  delete copy.sourceTable
  if (copy.ref) {
    copy.ref = m.nextRef(table)
    copy.date = today()
    if (copy.due && copy.due < copy.date) copy.due = copy.date
  }
  if (copy.code) copy.code = ''
  if (copy.name) copy.name += ' (Kopya)'
  return copy
}
export function receiptForInvoice(r: Row, m: Model): Partial<Row> {
  const table = 'sales-invoices'
  return {
    party: r.party,
    date: today(),
    description: (r.ref || r.name) + ' · ' + single(table),
    project: r.project,
    source: r.id,
    sourceTable: table,
    ref: m.nextRef('receipts'),
    currency: r.currency,
    rate: r.rate,
    invoice: r.id,
    amount: m.books.open(table, r),
    bank: m.rows(accountTable)[0]?.id || '',
  }
}
