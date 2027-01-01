import type { Key, ReactNode } from 'react'
import { useDefter } from '../provider.js'
import { EmptyState } from './primitives.js'

export type TableProps = {
  label: string
  headers: ReactNode[]
  rows: ReactNode[][]
  /** Include a stable key for stateful cells that can move. */
  rowKey?: (row: ReactNode[], index: number) => Key
  numeric?: number[]
  totals?: ReactNode[]
  empty?: ReactNode
}
export function Table({ label, headers, rows, rowKey, numeric = [], totals, empty }: TableProps) {
  const { t } = useDefter()
  function cells(row: ReactNode[], header = false) {
    return row.map((value, i) => {
      const className = numeric.includes(i) ? 'right money' : ''
      return header ? (
        <th key={i} scope="col" className={className}>
          {value}
        </th>
      ) : (
        <td key={i} className={className}>
          {value}
        </td>
      )
    })
  }
  return (
    <div className="table-wrap" role="region" aria-label={label} tabIndex={0}>
      <table className="data-table" aria-label={label}>
        <thead>
          <tr>{cells(headers, true)}</tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows.map((row, i) => <tr key={rowKey?.(row, i) ?? i}>{cells(row)}</tr>)
          ) : (
            <tr>
              <td colSpan={headers.length}>
                {empty ?? <EmptyState title={t('table.empty', 'Henüz kayıt yok')} />}
              </td>
            </tr>
          )}
        </tbody>
        {totals && (
          <tfoot>
            <tr>{cells(totals)}</tr>
          </tfoot>
        )}
      </table>
    </div>
  )
}
