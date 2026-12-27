import type { Model } from '../domain/model'
import type { Row } from '../domain/types'
import { accountTable, single } from '../domain/navigation'
import { today } from '../domain/values'

export function duplicate(table: string, row: Row, m: Model): Partial<Row> {
  const copy: Partial<Row> = structuredClone(row)
  delete copy.id
  delete copy.source
  delete copy.invoice
  delete copy.sourceTable
  if (table.endsWith('-quotes')) copy.quoteState = 'Taslak'
  if (copy.ref) {
    copy.ref = m.nextRef(table)
    copy.date = today()
    if (copy.due && copy.due < copy.date) copy.due = copy.date
  }
  if (copy.code) copy.code = ''
  if (copy.name) copy.name += ' (Kopya)'
  return copy
}
export function conversion(t: string, r: Row, dest: string, m: Model): Partial<Row> {
  const draft: Partial<Row> = {
    party: r.party,
    date: today(),
    description: (r.ref || r.name) + ' · ' + single(t),
    project: r.project,
    source: r.id,
    sourceTable: t,
    ref: m.nextRef(dest),
    currency: r.currency,
    rate: r.rate,
  }
  if (['payments', 'receipts'].includes(dest)) {
    draft.invoice = r.id
    draft.amount = m.books.open(t, r)
    draft.bank = m.rows(accountTable)[0]?.id || ''
  } else {
    draft.lines = structuredClone(r.lines || [])
    if (r.globalDiscount)
      for (const line of draft.lines)
        line.discount = +(
          (1 - (1 - (line.discount || 0) / 100) * (1 - r.globalDiscount / 100)) *
          100
        ).toFixed(2)
  }
  return draft
}
