import { useEffect, useMemo, useRef, useState } from 'react'
import { norm } from '../utils.js'
import type { DataTableProps, TableView } from './DataTable.js'

export function tableResults<T>(
  { server, rows, columns, date, filters, search }: DataTableProps<T>,
  view: TableView,
  locale: string,
) {
  if (server) return rows
  const q = norm(view.q)
  const dateActive = date && (view.from || view.to)
  const activeFilters = filters?.filter((f) => Object.hasOwn(view.filters, f.key) && view.filters[f.key])
  const filtered =
    q || dateActive || activeFilters?.length
      ? rows.filter((row) => {
          if (dateActive) {
            const d = date(row)
            if (!d || (view.from && d < view.from) || (view.to && d > view.to)) return false
          }
          if (activeFilters?.some((f) => !f.match(row, view.filters[f.key]))) return false
          return !q || norm([search?.(row), ...columns.map((c) => c.get(row))].join(' ')).includes(q)
        })
      : rows
  const sort = columns[view.sort]
  if (!sort) return filtered
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' })
  // Always sort an owned array. Input order must survive view changes.
  return (filtered === rows ? rows.slice() : filtered).sort((left, right) => {
    const a = sort.get(left)
    const b = sort.get(right)
    return (
      view.dir *
      (typeof a === 'number' && typeof b === 'number'
        ? a - b
        : collator.compare(String(a ?? ''), String(b ?? '')))
    )
  })
}

export function useTableSelection<T>(
  {
    server,
    rowKey,
    selectable: mode,
    initialSelectedKeys,
    selectedKeys,
    onSelectionChange,
  }: DataTableProps<T>,
  results: T[],
  visible: boolean,
) {
  const [selecting, setSelecting] = useState(() => !!(selectedKeys ?? initialSelectedKeys)?.length)
  const [local, setLocal] = useState(() => new Set(initialSelectedKeys))
  // Controlled keys may arrive after mount and remain authoritative until the owner clears them.
  const selectable = mode === true || (mode === 'toggle' && (selecting || !!selectedKeys?.length))
  const editable = selectedKeys === undefined || !!onSelectionChange
  const enabled = visible && selectable
  const { keys, selected, checked } = useMemo(() => {
    const keys = selectedKeys !== undefined ? new Set(selectedKeys) : local
    const checked = enabled && keys.size ? results.filter((row) => keys.has(rowKey(row))) : []
    // In server mode an absent key may be on a different page; do not drop it.
    const selected = !enabled
      ? new Set<string>()
      : !server && checked.length < keys.size
        ? new Set(checked.map(rowKey))
        : keys
    return { keys, selected, checked }
  }, [enabled, selectedKeys, local, rowKey, results, server])

  const lastPruned = useRef<string | null>(null)
  useEffect(() => {
    if (keys.size === selected.size) {
      lastPruned.current = null
      return
    }
    if (selectedKeys === undefined) setLocal(selected)
    // A read-only owner can keep sending the same removed keys. Notify at most once.
    const token = JSON.stringify([[...keys], [...selected]])
    if (token === lastPruned.current) return
    lastPruned.current = token
    onSelectionChange?.([...selected], checked)
  }, [selected, checked, keys, selectedKeys, onSelectionChange])

  function request(next: Set<string>) {
    if (!editable) return
    if (selectedKeys === undefined) setLocal(next)
    onSelectionChange?.([...next], next.size ? results.filter((row) => next.has(rowKey(row))) : [])
  }
  function toggle(group: T[], value: boolean) {
    const next = new Set(selected)
    group.forEach((row) => {
      const key = rowKey(row)
      if (value) next.add(key)
      else next.delete(key)
    })
    request(next)
  }
  function clear() {
    if (selected.size) request(new Set())
  }

  return {
    selectable,
    editable,
    selected,
    checked,
    toggle,
    clear,
    toggleSelection() {
      if (selectable) clear()
      setSelecting(!selectable)
    },
  }
}
