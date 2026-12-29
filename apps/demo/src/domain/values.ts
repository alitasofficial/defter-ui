import type { Company, Line, Row } from './types'
import { parseDecimal } from '@defter/ui/utils'

const clock = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Istanbul' })
export const today = () => clock.format(new Date())
export const shiftDay = (date: string, days: number) =>
  new Date(Date.parse(date) + days * 86400000).toISOString().slice(0, 10)
export const validDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  value > '0001-01-01' &&
  Number.isFinite(Date.parse(value)) &&
  shiftDay(value, 0) === value
export function uid() {
  const bytes = crypto.getRandomValues(new Uint8Array(12))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}
export { norm } from '@defter/ui/utils'
export const rnd = (v: number) => Math.round((Number(v || 0) + Number.EPSILON) * 100) / 100
export const amountSum = <T>(data: readonly T[], value: (row: T) => number | undefined) =>
  data.reduce((n, x) => n + Math.round(rnd(value(x) || 0) * 100), 0) / 100

// Native type="number" inputs return dot-decimal strings, not localized drafts.
export function parseNumber(n: unknown) {
  if (typeof n === 'number') return n
  let a = String(n ?? '')
    .trim()
    .replace(/[\s₺]/g, '')
  if (a.includes(',')) a = a.replaceAll('.', '').replace(',', '.')
  return Number(a)
}
export function decimal(value: unknown, precision = 2, signed = false) {
  const text = typeof value === 'number' ? inputNumber(value) : String(value ?? '').trim()
  if (!signed && text.startsWith('-')) return NaN
  const n = parseDecimal(text, precision)
  return Math.abs(n) <= 1e12 ? n : NaN
}
export const inputNumber = (n?: number) => (n == null ? '' : String(n).replace('.', ','))
export const taxPrecision = 4

export function calc(lines: Line[] = [], discount = 0) {
  // Round the net amount and tax of each line to kuruş before summing.
  let net = 0,
    tax = 0
  for (const line of lines) {
    const base = rnd(
      ((((line.qty || 0) * (line.price || 0) * (100 - (line.discount || 0))) / 100) * (100 - discount)) /
        100,
    )
    net += Math.round(base * 100)
    tax += Math.round(rnd((base * (line.tax || 0)) / 100) * 100)
  }
  return { net: net / 100, tax: tax / 100, amount: (net + tax) / 100 }
}
export const rowTotal = (row: Row) => row.amount ?? amountSum(row.lines || [], (l) => l.debit)
export const caption = (row?: Row) =>
  row ? [row.code, row.name || row.ref].filter(Boolean).join(' · ') : ''
export function settingsOf(c: Company, k: string) {
  const settings = c.settings[k]
  return typeof settings === 'object' && settings ? settings : {}
}
const numberFormats = Array.from(
  { length: 9 },
  (_, d) => new Intl.NumberFormat('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d }),
)
export function formatters(c: Company) {
  const { style, numbers } = settingsOf(c, 'date-and-number-format-form')
  const symbol = settingsOf(c, 'base-currency-form').symbol === 'TL' ? 'TL' : '₺'
  const fmt = (date?: string) => {
    if (!date || date === '0001-01-01') return 'Açılış'
    return style === 'YYYY-AA-GG'
      ? date.slice(0, 10)
      : date
          .slice(0, 10)
          .split('-')
          .reverse()
          .join(style === 'GG/AA/YYYY' ? '/' : '.')
  }
  const num = (n = 0, d = 2) => {
    const a = numberFormats[d].format(n || 0)
    return numbers === '1,234.56' ? a.replace(/[,.]/g, (c) => (c === ',' ? '.' : ',')) : a
  }
  const money = (n = 0) => num(n) + ' ' + symbol
  // Unit prices may have sub-kuruş precision even when the posted line total does not.
  const unitPrice = (n = 0, currency = 'TRY') => {
    const digits = Math.min(6, Math.max(2, String(n).split('.')[1]?.length ?? 0))
    return num(n, digits) + ' ' + (currency === 'TRY' ? symbol : currency)
  }
  const balance = (n: number) => money(Math.abs(n)) + (n > 0 ? ' alacak' : n < 0 ? ' borç' : '')
  const quantities = <T>(
    data: T[],
    value: (x: T) => number | undefined,
    unit: (x: T) => string | undefined,
  ) => {
    const sums = new Map<string, number>()
    for (const x of data) {
      const u = unit(x)?.trim() || ''
      sums.set(u, (sums.get(u) || 0) + Math.round((value(x) || 0) * 1e8))
    }
    return [...sums]
      .sort(([a], [b]) => a.localeCompare(b, 'tr'))
      .map(([u, n]) => {
        const q = n / 1e8
        return num(q, Number.isInteger(q) ? 0 : n % 100 ? 8 : n % 100000 ? 6 : 3) + (u ? ' ' + u : '')
      })
      .join('\n')
  }
  return { fmt, num, money, unitPrice, balance, quantities }
}
