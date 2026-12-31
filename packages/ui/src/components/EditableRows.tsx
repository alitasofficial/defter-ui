import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { Button } from './primitives.js'

type RowId = string | number

export interface EditableRowContext<T> {
  index: number
  update: (next: T) => void
}

export interface EditableRowsProps<T> {
  label: string
  rows: readonly T[]
  rowKey: (row: T) => RowId
  createRow: () => T
  renderRow: (row: T, context: EditableRowContext<T>) => ReactNode
  onChange: (rows: T[]) => void
  addLabel?: string
  minRows?: number
}

function controls(row: HTMLElement) {
  return Array.from(
    row.querySelectorAll<HTMLElement>(
      ':is(input,select,textarea,button,a[href],[tabindex]):not(:disabled,[type=hidden],[tabindex="-1"])',
    ),
  ).filter((element) => element.getClientRects().length > 0)
}

export function EditableRows<T>({
  label,
  rows,
  rowKey,
  createRow,
  renderRow,
  onChange,
  addLabel = 'Satır ekle',
  minRows = 0,
}: EditableRowsProps<T>) {
  const nodes = useRef(new Map<RowId, HTMLDivElement>())
  const addButton = useRef<HTMLButtonElement>(null)
  const pendingFocus = useRef<{ key?: RowId } | null>(null)

  // Resolve the requested key after the controlled list has committed its new order.
  useLayoutEffect(() => {
    const pending = pendingFocus.current
    if (!pending) return
    pendingFocus.current = null
    const row = pending.key === undefined ? undefined : nodes.current.get(pending.key)
    const target = (row && controls(row)[0]) ?? addButton.current
    target?.focus()
  }, [rows])

  function add() {
    const next = createRow()
    pendingFocus.current = { key: rowKey(next) }
    onChange([...rows, next])
  }

  function remove(index: number) {
    const next = rows.filter((_, i) => i !== index)
    pendingFocus.current = next.length ? { key: rowKey(next[Math.min(index, next.length - 1)]) } : {}
    onChange(next)
  }

  function navigate(event: KeyboardEvent<HTMLDivElement>, index: number) {
    const target = event.target as HTMLElement
    if (event.defaultPrevented || event.nativeEvent.isComposing || !event.currentTarget.contains(target))
      return
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault()
      if (!event.repeat) add()
      return
    }
    if (!event.altKey || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return
    if (target.closest('select,[role="combobox"]')) return
    const next = index + (event.key === 'ArrowDown' ? 1 : -1)
    if (next < 0 || next >= rows.length) return
    const node = nodes.current.get(rowKey(rows[next]))
    if (!node) return
    const column = controls(event.currentTarget).indexOf(target)
    const fields = controls(node)
    const destination = fields[column] ?? fields[0]
    if (!destination) return
    event.preventDefault()
    destination.focus()
  }

  return (
    <div className="ui-editable-rows" role="group" aria-label={label}>
      {rows.map((row, index) => {
        const key = rowKey(row)
        const position = `${label} · ${index + 1}.`
        return (
          <div
            key={key}
            ref={(node) => {
              if (node) nodes.current.set(key, node)
              else nodes.current.delete(key)
            }}
            className="ui-editable-row"
            role="group"
            aria-label={`${position} satır`}
            onKeyDown={(event) => navigate(event, index)}
          >
            <div className="ui-editable-fields">
              {renderRow(row, {
                index,
                update: (next) => onChange(rows.map((item, i) => (i === index ? next : item))),
              })}
            </div>
            <Button
              aria-label={`${position} satırı sil`}
              title="Satırı sil"
              icon="trash-2"
              variant="danger"
              disabled={rows.length <= minRows}
              onClick={() => remove(index)}
            />
          </div>
        )
      })}
      <Button ref={addButton} icon="plus" aria-keyshortcuts="Control+Enter Meta+Enter" onClick={add}>
        {addLabel}
      </Button>
    </div>
  )
}
