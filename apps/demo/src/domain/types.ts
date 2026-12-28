import type { Mode } from '@defter/ui'

export type Range = { from?: string; to?: string }
export type Fields = Record<string, string>
export type User = { id: string; name: string; role: string }
export type Log = { at: string; path: string; user: string; text: string }
export type Draft = { at: string; to: string; subject: string; body: string; path: string }
export type PaperEvent = {
  date: string
  status: string
  party?: string
  bank?: string
  link?: string
  note?: string
  reversals?: { t: string; id: string }[]
}

export interface Line {
  id?: string
  item?: string
  description?: string
  qty?: number
  unit?: string
  price?: number
  discount?: number
  tax?: number
  account?: string
  debit?: number
  credit?: number
  sourceLine?: number
  source?: string
  system?: number
  counted?: number
  species?: string
  length?: number
  lot?: string
}

// Demo backups use a shared, sparse document format across all registers.
// The index signature also permits the configured fields of definitions.
export interface Row {
  [field: string]: unknown
  id: string
  ref?: string
  code?: string
  date?: string
  due?: string
  name?: string
  kind?: string
  active?: string
  description?: string
  type?: string
  unit?: string
  group?: string
  qty?: number
  price?: number
  cost?: number
  limit?: number
  amount?: number
  net?: number
  tax?: number
  opening?: number
  rate?: number
  currency?: string
  foreignOpening?: number
  foreignAmount?: number
  openingRate?: number
  applied?: number
  targetRate?: number
  targetCurrency?: string
  targetAmount?: number
  globalDiscount?: number
  party?: string
  toParty?: string
  other?: string
  otherName?: string
  contact?: string
  alias?: string
  taxNumber?: string
  iban?: string
  email?: string
  phone?: string
  billing?: string
  shipping?: string
  address?: string
  note?: string
  internalNote?: string
  method?: string
  bank?: string
  toBank?: string
  employee?: string
  project?: string
  item?: string
  invoice?: string
  asset?: string
  status?: string
  source?: string
  sourceTable?: string
  lines?: Line[]
  documentTitle?: string
  quoteState?: string
  paymentTerms?: string
  deliveryTerms?: string
  generalTerms?: string
  showBanks?: boolean
  fromLocation?: string
  toLocation?: string
  balanceType?: string
  paperIds?: string[]
  paperMode?: string
  events?: PaperEvent[]
  direction?: string
  issuer?: string
  bankName?: string
  plate?: string
  driver?: string
  seller?: string
  forest?: string
  vehicle?: string
  freight?: number
  paymentStatus?: string
  paymentResponsibility?: string
  category?: string
  department?: string
  side?: string
  path?: string
  fields?: Fields
}

export type Tables = Record<string, Row[]>
export type MenuGroup = { id: string; title: string; modules: string[] }
export type MenuGrouping = { enabled: boolean; groups: MenuGroup[] }
export interface Company {
  id: string
  name: string
  tables: Tables
  users: User[]
  visible: string[]
  menuOrder?: string[]
  menuGrouping?: MenuGrouping
  history: Log[]
  settings: { lock?: string; [key: string]: Fields | string | undefined }
  preferences: Record<string, { hidden: number[]; order?: number[]; splitAmounts?: boolean }>
  filters: Record<string, Fields>
  period?: Range
  saved: unknown[]
  outbox: Draft[]
}
export type Database = { version: 1; companies: Company[]; active: string; mode?: Mode }
export type StatementLine = [string, number]
export type Statement = Record<
  'assets' | 'liabilities' | 'equity' | 'income' | 'expenses',
  StatementLine[]
> & { profit: number }
export type Cell = string | number
export type Report = { headers: string[]; rows: Cell[][]; totals?: Cell[]; numeric?: number[] }
export type Entry = { r: Row; date: string; value: number; table: string }
export type StockEntry = {
  table: string
  id: string
  date: string
  ref?: string
  description?: string
  qty: number
}
export type LedgerLine = {
  account: string
  table: string
  id: string
  date: string
  debit: number
  credit: number
  ref?: string
  description?: string
}
export interface Books {
  bank(id?: string, to?: string): number
  party(id?: string, to?: string): number
  stock(id?: string, to?: string): number
  open(table: string, r: Row): number
  summary(from?: string, to?: string): Statement
  report(key: string, from?: string, to?: string, party?: string, account?: string): Report
  ledger(): LedgerLine[]
  accounts(): string[]
  quantity(n?: number): string
  entriesForParty(id?: string, to?: string): Entry[]
  entriesForBank(id?: string, to?: string): Entry[]
  legs(r: Row): { party: string; supplier: boolean; value: number }[]
  stockEntries(id?: string, to?: string): StockEntry[]
}
