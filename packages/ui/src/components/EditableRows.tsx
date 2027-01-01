import { useLayoutEffect, useRef, useState, type ClipboardEvent, type ReactNode } from 'react'
import { useDefter } from '../provider.js'
import { canWrite, fields, navigate, textInput } from './editableFields.js'
import { pasteRows, type EditableRowColumn, type PasteIssue } from './editablePaste.js'
import { Alert, Button } from './primitives.js'

export type { EditableRowColumn } from './editablePaste.js'

type RowId = string | number
type Issue = PasteIssue | 'add' | 'clipboard'

export interface EditableRowContext<T> {
  index: number
  update: (next: T) => void
  /** Spread directly onto Input, MoneyInput, Select or another Defter field. */
  cell?: (key: string) => { 'data-editable-cell': string; error?: string }
}

export interface EditableRowsProps<T> {
  label: string
  rows: readonly T[]
  rowKey: (row: T) => RowId
  createRow: () => T
  // Previous context objects remain valid; the renderer always receives cell().
  renderRow: (row: T, context: Required<EditableRowContext<T>>) => ReactNode
  onChange: (rows: T[]) => void
  addLabel?: string
  minRows?: number
  maxRows?: number
  canRemoveRow?: (row: T, index: number) => boolean
  /** Opt in: Enter/Shift+Enter move between fields instead of submitting the form. */
  enterNavigation?: boolean
  columns?: readonly EditableRowColumn<T>[]
}

export function EditableRows<T>({
  label,
  rows,
  rowKey,
  createRow,
  renderRow,
  onChange,
  addLabel,
  minRows = 0,
  maxRows = Infinity,
  canRemoveRow,
  enterNavigation = false,
  columns = [],
}: EditableRowsProps<T>) {
  const { t } = useDefter()
  const nodes = useRef(new Map<RowId, HTMLDivElement>())
  const addButton = useRef<HTMLButtonElement>(null)
  const pendingFocus = useRef<{ key?: RowId; removed?: RowId; source: Element | null } | null>(null)
  const [issue, setIssue] = useState<{ key?: RowId; reason: Issue } | null>(null)
  const canAdd = rows.length + 1 <= maxRows
  const pasteEnabled = columns.some((column) => column.paste)
  const byKey = new Map(columns.map((column) => [column.key, column]))

  function message(reason: Issue) {
    switch (reason) {
      case 'add':
        return t('rows.addError', 'Satır eklenemedi. Yeniden deneyin.')
      case 'clipboard':
        return t('rows.clipboard', 'Pano okunamadı. Aralığı yeniden kopyalayıp yapıştırın.')
      case 'identity':
        return t('rows.identity', 'Satır kimliği benzersiz ve sabit olmalıdır.')
      case 'limit':
        return t('rows.limit', 'Aralık çok büyük. Daha az hücre kopyalayın.')
      case 'format':
        return t('rows.format', 'Eşit genişlikte, geçerli bir hücre aralığı kopyalayın.')
      case 'range':
        return t('rows.range', 'Aralık satır veya sütun sınırını aşıyor. Daha küçük bir aralık seçin.')
      case 'locked':
        return t('rows.locked', 'Aralıkta düzenlenemeyen bir hücre var. Hiçbir değer değiştirilmedi.')
      case 'invalid':
        return t('rows.invalid', 'Aralık yapıştırılamadı. Değerleri kontrol edip yeniden deneyin.')
    }
  }

  function rowAt(index: number) {
    if (index >= 0 && index < rows.length) return nodes.current.get(rowKey(rows[index]))
  }

  // Resolve keys after the controlled list commits. A rejected change or intervening
  // user focus must not make an unrelated rerender jump back into the editor.
  useLayoutEffect(() => {
    const pending = pendingFocus.current
    if (!pending) return
    pendingFocus.current = null
    if (pending.removed !== undefined && nodes.current.has(pending.removed)) return
    if (document.activeElement !== pending.source && document.activeElement !== document.body) return
    if (pending.key === undefined) return addButton.current?.focus()
    const row = nodes.current.get(pending.key)
    if (row) (fields(row)[0] ?? row).focus()
  }, [rows])

  function publish(next: T[]) {
    setIssue(null)
    onChange(next)
  }

  function add() {
    if (!canAdd) return
    let next: T
    try {
      next = createRow()
    } catch {
      setIssue({ reason: 'add' })
      return
    }
    const key = rowKey(next)
    if (nodes.current.has(key)) {
      setIssue({ reason: 'identity' })
      return
    }
    pendingFocus.current = { key, source: document.activeElement }
    publish([...rows, next])
  }

  function remove(index: number) {
    const next = rows.filter((_, i) => i !== index)
    pendingFocus.current = {
      key: next.length ? rowKey(next[Math.min(index, next.length - 1)]) : undefined,
      removed: rowKey(rows[index]),
      source: document.activeElement,
    }
    publish(next)
  }

  function paste(event: ClipboardEvent<HTMLDivElement>, index: number) {
    const target = event.target as HTMLElement
    const column = target.dataset.editableCell
    if (
      event.defaultPrevented ||
      column === undefined ||
      !textInput(target) ||
      target.closest('.ui-editable-row') !== event.currentTarget ||
      !fields(event.currentTarget).includes(target)
    )
      return
    let text: string
    try {
      text = event.clipboardData.getData('text/plain')
    } catch {
      event.preventDefault()
      setIssue({ key: rowKey(rows[index]), reason: 'clipboard' })
      return
    }
    // Firefox presents an unreadable clipboard as an empty DataTransfer.
    if (!text && !event.clipboardData.types.includes('text/plain')) {
      event.preventDefault()
      setIssue({ key: rowKey(rows[index]), reason: 'clipboard' })
      return
    }
    if (!/[\t\r\n]/.test(text)) return
    event.preventDefault()
    const next = pasteRows(
      {
        rows,
        rowKey,
        createRow,
        columns,
        index,
        column,
        maxRows,
        canWrite(i, keys) {
          const node = rowAt(i)
          return !!node && canWrite(node, keys)
        },
      },
      text,
    )
    if (typeof next === 'string') setIssue({ key: rowKey(rows[index]), reason: next })
    else publish(next)
  }

  return (
    <div className="ui-editable-rows" role="group" aria-label={label}>
      {rows.map((row, index) => {
        const key = rowKey(row)
        const position = label + ' · '
        const number = String(index + 1)
        const removable = rows.length - 1 >= minRows && (canRemoveRow?.(row, index) ?? true)
        return (
          <div
            key={typeof key + ':' + key}
            tabIndex={-1}
            ref={(node) => {
              if (node) nodes.current.set(key, node)
              else nodes.current.delete(key)
            }}
            className="ui-editable-row"
            role="group"
            aria-label={position + t('rows.row', '{n}. satır').replace('{n}', number)}
            onKeyDown={(event) => navigate(event, index, rowAt, enterNavigation, add)}
            onPaste={pasteEnabled ? (event) => paste(event, index) : undefined}
          >
            <div className="ui-editable-fields">
              {renderRow(row, {
                index,
                cell: (name) => {
                  const error = byKey.get(name)?.error?.(row, index)
                  return { 'data-editable-cell': name, ...(error && { error }) }
                },
                update: (next) => {
                  if (rowKey(next) !== key) return setIssue({ key, reason: 'identity' })
                  publish(rows.map((item, i) => (i === index ? next : item)))
                },
              })}
            </div>
            <Button
              aria-label={position + t('rows.delete', '{n}. satırı sil').replace('{n}', number)}
              title={t('rows.remove', 'Satırı sil')}
              icon="trash-2"
              variant="danger"
              disabled={!removable}
              onClick={() => {
                if (removable) remove(index)
              }}
            />
            {issue && issue.key === key && <Alert tone="danger">{message(issue.reason)}</Alert>}
          </div>
        )
      })}
      <Button
        ref={addButton}
        icon="plus"
        aria-keyshortcuts="Control+Enter Meta+Enter"
        disabled={!canAdd}
        onClick={add}
      >
        {addLabel ?? t('rows.add', 'Satır ekle')}
      </Button>
      {issue && issue.key === undefined && <Alert tone="danger">{message(issue.reason)}</Alert>}
    </div>
  )
}
