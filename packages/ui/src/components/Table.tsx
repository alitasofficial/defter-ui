import type { ReactNode } from 'react'
import { EmptyState } from './primitives.js'

type TableProps = {
  label: string
  headers: ReactNode[]
  rows: ReactNode[][]
  numeric?: number[]
  totals?: ReactNode[]
  empty?: ReactNode
}
export function Table({ label, headers, rows, numeric = [], totals, empty }: TableProps) {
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
            rows.map((row, i) => <tr key={i}>{cells(row)}</tr>)
          ) : (
            <tr>
              <td colSpan={headers.length}>{empty ?? <EmptyState title="Henüz kayıt yok" />}</td>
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
