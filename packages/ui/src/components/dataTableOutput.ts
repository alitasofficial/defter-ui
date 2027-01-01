import { useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { TableView } from './DataTable.js'
import type { TableColumn } from './dataTableColumns.js'

export type TableOutputKind = 'csv' | 'copy' | 'print'
export interface TableOutputOptions {
  /** Default: selected rows if any, otherwise all filtered rows (loaded page on the server). */
  rows?: 'auto' | 'filtered' | 'page' | 'selected'
  /** Allowlist. May narrow, but never expand, the visible columns. */
  columns?: readonly string[]
  totals?: boolean
}

export interface TableOutput {
  kind: TableOutputKind
  scope: 'filtered' | 'page' | 'selected'
  columnIds: string[]
  rowKeys: string[]
  view: TableView
  total: number
  server: boolean
  includesOpening: boolean
  includesTotals: boolean
}

export interface OutputPlan<T> {
  kind: TableOutputKind
  scope: TableOutput['scope']
  columns: TableColumn<T>[]
  rows: T[]
  includesOpening: boolean
  includesTotals: boolean
  enabled: boolean
}

export function planOutput<T>(
  kind: TableOutputKind,
  options: TableOutputOptions | false | undefined,
  context: {
    shown: TableColumn<T>[]
    results: T[]
    pageRows: T[]
    checked: T[]
    selectedCount: number
    hasOpening: boolean
    firstPage: boolean
    server: boolean
    exportTotals: boolean
  },
): OutputPlan<T> {
  const {
    shown,
    results,
    pageRows,
    checked,
    selectedCount,
    hasOpening,
    firstPage,
    server,
    exportTotals,
  } = context
  const config = options || {}
  const allowed = config.columns
  const columns =
    options === false
      ? []
      : allowed === undefined
        ? shown
        : shown.filter(({ id }) => Array.isArray(allowed) && allowed.includes(id))
  const requested = config.rows ?? 'auto'
  const scope =
    requested === 'auto' ? (selectedCount ? 'selected' : server ? 'page' : 'filtered') : requested
  const rows = scope === 'selected' ? checked : scope === 'page' ? pageRows : results
  // Never substitute the current page for an unloaded global result or a partial selection.
  const complete =
    scope === 'selected'
      ? selectedCount === checked.length
      : scope === 'page' || (scope === 'filtered' && !server)
  const includesOpening = hasOpening && scope !== 'selected' && (scope === 'filtered' || firstPage)
  const includesTotals = config.totals ?? (kind === 'print' || (kind === 'csv' && exportTotals))
  const enabled = columns.length > 0 && complete && (rows.length > 0 || includesOpening)
  return { kind, scope, columns, rows, includesOpening, includesTotals, enabled }
}

export function outputScope<T>(plan: OutputPlan<T>, rowKey: (row: T) => string) {
  return {
    scope: plan.scope,
    columnIds: plan.columns.map((c) => c.id),
    rowKeys: plan.rows.map(rowKey),
    includesOpening: plan.includesOpening,
    includesTotals: plan.includesTotals,
  }
}

export function reportOutput<T>(
  plan: OutputPlan<T>,
  {
    onOutput,
    rowKey,
    view,
    total,
    server,
  }: {
    onOutput?: (output: TableOutput) => void
    rowKey: (row: T) => string
    view: TableView
    total: number
    server: boolean
  },
) {
  if (!plan.enabled) return
  onOutput?.({
    kind: plan.kind,
    ...outputScope(plan, rowKey),
    total,
    server,
    view: { ...view, filters: { ...view.filters } },
  })
}

type Scalar = string | number | null | undefined

/** Preserve actual numbers, including negatives. Treat untrusted text as text in spreadsheets. */
function safe(value: Scalar): Scalar {
  return typeof value === 'string' && /^[\s\p{Cf}\p{Cc}]*[=+@\-＝＋＠－]/u.test(value)
    ? "'" + value
    : value
}

export function summaryData<T>(
  columns: TableColumn<T>[],
  rows: T[],
  from: string,
  caption: string,
  opening = false,
) {
  const values = columns.map((c) => (opening ? c.opening?.(from) : c.summary?.(rows, from)))
  const labelAt = values.findIndex(blank)
  if (labelAt >= 0) values[labelAt] = caption
  return { values, labelAt }
}

export function blank(value: Scalar) {
  return value == null || value === ''
}

export function outputGrid<T>(plan: OutputPlan<T>, from: string, opening: string, totalLabel: string) {
  if (!plan.enabled) return []
  const { columns, rows } = plan
  const grid: Scalar[][] = [columns.map((c) => safe(c.label))]
  if (plan.includesOpening) grid.push(summaryData(columns, rows, from, opening, true).values.map(safe))
  for (const row of rows) grid.push(columns.map((c) => safe((c.exportValue ?? c.get)(row))))
  if (plan.includesTotals) grid.push(summaryData(columns, rows, from, totalLabel).values.map(safe))
  return grid
}

export function copyText(grid: Scalar[][]) {
  return grid
    .map((row) =>
      row.map((value) => String(value ?? '').replace(/[\p{Cc}\u2028\u2029]/gu, ' ')).join('\t'),
    )
    .join('\n')
}

/** A retained custom header action must obey the latest visibility and output policy. */
export function useExportAction(action: () => void) {
  const latest = useRef<(() => void) | null>(action)
  useLayoutEffect(() => {
    latest.current = action
    return () => {
      latest.current = null
    }
  }, [action])
  return () => latest.current?.()
}

export function usePrint(onPrint: () => void) {
  const [printing, setPrinting] = useState(false)
  useLayoutEffect(() => {
    const before = () => {
      if (printing) return
      flushSync(() => setPrinting(true))
      onPrint()
    }
    const after = () => setPrinting(false)
    window.addEventListener('beforeprint', before)
    window.addEventListener('afterprint', after)
    return () => {
      window.removeEventListener('beforeprint', before)
      window.removeEventListener('afterprint', after)
    }
  }, [onPrint, printing])
  return printing
}
