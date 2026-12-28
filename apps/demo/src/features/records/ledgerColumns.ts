import type { Column } from '@defter/ui'
import type { Model } from '../../domain/model'
import type { Movement } from '../../domain/movements'

// Sum signed debits and credits in kuruş. A closing balance is the latest
// snapshot for one account, even when a user changes the table sort order.
export function ledgerColumns<T>(
  m: Model,
  find: (r: T) => Movement | undefined,
  carry?: (from: string) => number,
): Column<T>[] {
  const display = (n?: number | null) => (n == null ? '–' : m.num(n / 100))
  function band(label: string, read: (entry: Movement) => number | null): Column<T> {
    const value = (r: T) => {
      const entry = find(r)
      return entry ? read(entry) : null
    }
    return {
      label,
      get: value,
      numeric: true,
      render: (r) => display(value(r)),
      exportValue: (r) => (value(r) == null ? '' : display(value(r))),
      summary: (list) => display(list.reduce((sum, r) => sum + (value(r) || 0), 0)),
    }
  }
  return [
    band('Borç', (e) => (e.value > 0 ? e.value : null)),
    band('Alacak', (e) => (e.value < 0 ? -e.value : null)),
    {
      ...band('Bakiye', (e) => e.balance),
      opening: carry ? (from) => display(carry(from)) : undefined,
      summary: (list, from) => {
        let last: Movement | undefined
        for (const r of list) {
          const e = find(r)
          if (!e || (last && last.scope !== e.scope)) return '–'
          if (!last || last.index < e.index) last = e
        }
        return display(last?.balance ?? carry?.(from))
      },
    },
  ]
}
