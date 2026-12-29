import type { Model } from './model'
import { moveKind } from './moves'
import { accountTable, single, pathFor } from './navigation'
import type { Entry } from './types'
import { rowTotal } from './values'

export function movements(m: Model, owner: string, id: string, includeLinks = false) {
  const { books, references, label, money } = m
  const party = owner === 'cariler'
  const data = party ? books.entriesForParty(id) : books.entriesForBank(id)
  let opening = 0
  const list: Entry[] = []
  for (const entry of data) {
    if (entry.table === owner && entry.date === '0001-01-01') opening += entry.value
    else if (!party || entry.value) list.push(entry)
  }
  if (includeLinks) {
    const seen = new Set(list.map((x) => x.table + '/' + x.r.id))
    for (const [table, r] of references(owner, id)) {
      if (!seen.has(table + '/' + r.id)) list.push({ table, r, date: r.date || '0001-01-01', value: 0 })
    }
  }
  let balance = opening
  const entries = list
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(({ r, table, date, value }, index) => {
      balance += value
      const move = table === 'contact-moves'
      const other = move
        ? label('cariler', r.party === id ? r.toParty : r.party)
        : table === 'inter-account-transfers'
          ? label(accountTable, r.bank === id ? r.toBank : r.bank)
          : !party && r.party
            ? label('cariler', r.party)
            : ''
      const total = rowTotal(r)
      const side = value > 0 ? 'Borç' : value < 0 ? 'Alacak' : ''
      const detail = total && Math.abs(value) !== Math.round(total * 100) ? money(total) : ''
      const currency = party ? r.targetCurrency || r.currency : r.currency
      const units = party ? (r.targetAmount ?? r.foreignAmount) : r.foreignAmount
      const receiptAmount =
        table === 'receipts' && currency && currency !== 'TRY' && units != null
          ? m.fx.show(units, currency)
          : ''
      return {
        scope: id,
        id: table + '/' + r.id + '/' + index,
        path: pathFor(table, r.id),
        date,
        value,
        balance,
        side,
        index,
        row: r,
        table,
        ref: r.ref || r.name || single(table),
        kind: String(move ? moveKind(r) : single(table)),
        description: [other, r.description, receiptAmount, detail].filter(Boolean).join(' · '),
      }
    })
  const carry = (from: string) =>
    from ? (entries.findLast((e) => e.date < from)?.balance ?? opening) : opening
  return { entries, opening, carry }
}
export type Movement = ReturnType<typeof movements>['entries'][number]
