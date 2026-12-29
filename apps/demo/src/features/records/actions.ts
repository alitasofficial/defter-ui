import type { Model } from '../../domain/model'
import type { Row } from '../../domain/types'
import { single } from '../../domain/navigation'
import { today } from '../../domain/values'

export function receiptNote(invoice?: Row) {
  return invoice ? (invoice.ref || invoice.name) + ' · ' + single('sales-invoices') : ''
}

// Copy only the editable bank/cash draft, never the previous invoice allocation.
export function copyReceipt(
  row: Row,
  { get, nextRef }: Pick<Model, 'get' | 'nextRef'>,
  date = today(),
): Partial<Row> {
  const invoice = get('sales-invoices', row.invoice)
  return {
    ref: nextRef('receipts'),
    date,
    party: row.party,
    project: row.project,
    description: row.description === receiptNote(invoice) ? '' : row.description,
    bank: row.bank,
    currency: row.currency,
    rate: row.rate,
    targetCurrency: row.targetCurrency,
    targetRate: row.targetRate,
    amount: row.amount,
    foreignAmount: row.foreignAmount,
  }
}

export function duplicate(table: string, row: Row, m: Model): Partial<Row> {
  if (table === 'receipts') return copyReceipt(row, m)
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
    description: receiptNote(r),
    project: r.project,
    source: r.id,
    sourceTable: table,
    ref: m.nextRef('receipts'),
    invoice: r.id,
  }
}
