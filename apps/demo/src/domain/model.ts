import { createBooks } from './books'
import { createCurrency } from './currency'
import { createRecords } from './records'
import { createMoves } from './moves'
import { tableKeys, master } from './navigation'
import { refPrefixes } from './modules.json'
import { formatters, today, caption } from './values'
import type { Books, Company, Row } from './types'

export function model(company: Company) {
  const rows = (table: string): Row[] =>
    Object.hasOwn(company.tables, table) ? company.tables[table] : []
  const get = (table: string, id?: string) => (id ? rows(table).find((x) => x.id === id) : undefined)
  const label = (table: string, id?: string) => {
    const x = get(table, id)
    return x?.name || x?.ref || ''
  }
  const choices = (
    table: string,
    blank = 'Seçin…',
    match?: (row: Row) => boolean,
  ): [string, string][] => [
    ['', blank],
    ...(match ? rows(table).filter(match) : rows(table)).map(
      (x) => [x.id, caption(x)] as [string, string],
    ),
  ]
  function nextRef(table: string) {
    const prefix = (refPrefixes[tableKeys.indexOf(table)] || 'DM') + '-' + today().slice(0, 4) + '-'
    let i = 1
    for (const x of rows(table))
      if (x.ref?.startsWith(prefix)) i = Math.max(i, (Number(x.ref.slice(prefix.length)) || 0) + 1)
    return prefix + String(i).padStart(5, '0')
  }
  const base = { company, rows, get, label, nextRef, choices, ...formatters(company) }
  const books = createBooks(base) as unknown as Books
  const fx = createCurrency(base, books)
  const moves = createMoves(base, books, fx)
  const records = createRecords(base, moves, books)
  const references = (table: string, id: string): [string, Row][] => records.references(table, id)
  const locked = (table: string, row: Row) =>
    !!(company.settings.lock && row.date && row.date <= company.settings.lock && !master.includes(table))
  function deletionError(table: string, row: Row) {
    if (table === 'papers' || row.paperIds) return 'Bu kaydı Çek ve Senetler ekranından yönetin.'
    if (locked(table, row)) return 'Bu dönem kilitli.'
    if (references(table, row.id).length)
      return 'Bu kayda bağlı işlemler var. Önce bağlantıları kaldırın.'
    return ''
  }
  return { ...base, books, fx, moves, ...records, references, locked, deletionError }
}
export type Model = ReturnType<typeof model>
