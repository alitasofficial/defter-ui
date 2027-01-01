import { useState } from 'react'
import type { ColumnLayout } from './ColumnEditor.js'
import type { Column, DataTableProps, TableView } from './DataTable.js'

/** Persist this snapshot, not the original positions or translated labels. */
export interface TableColumnState {
  order: string[]
  hidden: string[]
  pinned: string[]
  widths: Record<string, number>
}

export interface TableColumn<T> extends Column<T> {
  id: string
  index: number
  width: number
  minWidth: number
  maxWidth: number
  pinned: boolean
  sized: boolean
}

function dimension(value: number | undefined, fallback: number) {
  return value != null && Number.isFinite(value) && value > 0 ? Math.round(value) : fallback
}

export function columnWidth(
  value: number,
  { minWidth, maxWidth }: { minWidth: number; maxWidth: number },
) {
  return Math.max(minWidth, Math.min(maxWidth, Math.round(value)))
}

function identify<T>(columns: Column<T>[]) {
  const used = new Set<string>()
  for (const { id } of columns) {
    if (id === undefined) continue
    if (!id.trim() || used.has(id)) throw new Error('DataTable: Column.id must be unique and non-empty')
    used.add(id)
  }
  return columns.map((column, index): TableColumn<T> => {
    // Missing IDs keep the legacy, index-based meaning. Avoid collisions with user IDs.
    let fallback = '@index:' + index
    while (used.has(fallback)) fallback = '@' + fallback
    const minWidth = Math.max(48, dimension(column.minWidth, 80))
    const maxWidth = Math.max(minWidth, dimension(column.maxWidth, 1000))
    return {
      ...column,
      id: column.id ?? fallback,
      index,
      minWidth,
      maxWidth,
      width: columnWidth(dimension(column.width, 160), { minWidth, maxWidth }),
      pinned: false,
      sized: column.width != null || column.minWidth != null || column.maxWidth != null,
    }
  })
}

export function normalizedOrder(ids: string[], saved?: readonly string[]): string[] {
  const valid = new Set(ids)
  const known = Array.isArray(saved) ? saved.filter((id) => valid.has(id)) : []
  return [...new Set([...known, ...ids])]
}

function normalize<T>(columns: TableColumn<T>[], state: Partial<TableColumnState>) {
  const ids = columns.map((column) => column.id)
  const hidden = new Set(Array.isArray(state.hidden) ? state.hidden : [])
  const pinned = new Set(Array.isArray(state.pinned) ? state.pinned : [])
  const widths: Record<string, number> = Object.fromEntries(
    columns.flatMap((column) => {
      const raw =
        state.widths && Object.hasOwn(state.widths, column.id) ? state.widths[column.id] : undefined
      return raw != null && Number.isFinite(raw) && raw > 0
        ? [[column.id, columnWidth(raw, column)]]
        : []
    }),
  )
  const order = normalizedOrder(ids, state.order)
  return {
    order,
    hidden: ids.filter((id) => hidden.has(id)),
    pinned: order.filter((id) => pinned.has(id)),
    widths,
  } satisfies TableColumnState
}

function legacyIds<T>(columns: TableColumn<T>[], indices?: number[]) {
  if (!Array.isArray(indices)) return []
  return indices.flatMap((i) => (Number.isInteger(i) && columns[i] ? [columns[i].id] : []))
}

export function useTableColumns<T>({
  columns,
  columnState,
  initialColumnState,
  onColumnStateChange,
  initialColumnOrder,
  initialHiddenColumns,
  columnOrder,
  hiddenColumns,
  onHiddenChange,
  onColumnLayoutChange,
}: DataTableProps<T>) {
  const resolved = identify(columns)
  const [initial] = useState({ initialColumnState, initialColumnOrder, initialHiddenColumns })
  const [local, setLocal] = useState<TableColumnState>()
  const saved = local ?? initial.initialColumnState
  const state = normalize(
    resolved,
    columnState
      ? {
          ...columnState,
          hidden: columnState.hidden ?? legacyIds(resolved, hiddenColumns),
          order: columnState.order ?? legacyIds(resolved, columnOrder),
        }
      : {
          ...saved,
          hidden:
            hiddenColumns !== undefined
              ? legacyIds(resolved, hiddenColumns)
              : (saved?.hidden ?? legacyIds(resolved, initial.initialHiddenColumns)),
          order:
            columnOrder !== undefined
              ? legacyIds(resolved, columnOrder)
              : (saved?.order ?? legacyIds(resolved, initial.initialColumnOrder)),
        },
  )
  const byId = new Map(resolved.map((column) => [column.id, column]))
  const hidden = new Set(state.hidden)
  const pinned = new Set(state.pinned)
  const sequence = [...state.pinned, ...state.order.filter((id) => !pinned.has(id))]
  const shown = sequence
    .filter((id) => !hidden.has(id))
    .map((id) => {
      const column = byId.get(id)!
      return {
        ...column,
        width: Object.hasOwn(state.widths, id) ? state.widths[id] : column.width,
        pinned: pinned.has(id),
        sized: column.sized || Object.hasOwn(state.widths, id),
      }
    })

  function change(patch: Partial<TableColumnState>) {
    const next = normalize(resolved, { ...state, ...patch })
    if (columnState === undefined) setLocal(next)
    if (patch.order || patch.hidden) {
      const index = (id: string) => byId.get(id)!.index
      const legacy: ColumnLayout = { order: next.order.map(index), hidden: next.hidden.map(index) }
      onHiddenChange?.(legacy.hidden)
      onColumnLayoutChange?.(legacy)
    }
    onColumnStateChange?.(next)
  }

  const editable = columnState === undefined || !!onColumnStateChange
  return {
    state,
    resolved,
    shown,
    change,
    editable,
    canEdit:
      editable &&
      (columnState !== undefined ||
        hiddenColumns === undefined ||
        !!onHiddenChange ||
        !!onColumnLayoutChange),
    canMove: columnState !== undefined || columnOrder === undefined || !!onColumnLayoutChange,
  }
}

/** A stale ID must never fall back to the now unrelated column at the saved index. */
export function resolveSort<T>(view: TableView, columns: Column<T>[], shown: TableColumn<T>[]) {
  const sort = view.sortId !== undefined ? columns.findIndex((c) => c.id === view.sortId) : view.sort
  if (!shown.some((c) => c.index === sort)) return { ...view, sort: -1, sortId: undefined, dir: 1 }
  return { ...view, sort, sortId: columns[sort].id }
}
