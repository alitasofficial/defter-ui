import { useRef, useState } from 'react'
import { useDefter } from '../provider.js'
import { Checkbox } from './fields.js'
import { normalizedOrder, type TableColumnState } from './dataTableColumns.js'
import { Icon } from './Icon.js'
import { Modal } from './overlays.js'
import { Button } from './primitives.js'
import { ReorderButtons } from './ReorderButtons.js'

/** Both lists use indices in the original columns array, including hidden columns. */
export interface ColumnLayout {
  order: number[]
  hidden: number[]
}

// Saved layouts may predate added or removed columns.
export function normalizeColumnLayout(count: number, { order, hidden }: ColumnLayout): ColumnLayout {
  const indices = Array.from({ length: count }, (_, i) => i)
  const valid = new Set(indices)
  const saved = Array.isArray(order) ? order.filter((i) => valid.has(i)) : []
  const excluded = new Set(Array.isArray(hidden) ? hidden : [])
  return {
    order: [...new Set([...saved, ...indices])],
    hidden: indices.filter((i) => excluded.has(i)),
  }
}

export function ColumnEditor({
  columns,
  initial,
  reorderable,
  onApply,
  onClose,
}: {
  columns: { id: string; label: string }[]
  initial: TableColumnState
  reorderable: boolean
  onApply: (layout: Pick<TableColumnState, 'order' | 'hidden'>) => void
  onClose: () => void
}) {
  const { t } = useDefter()
  const [draftOrder, setDraftOrder] = useState(initial.order)
  const [visibility, setVisibility] = useState(() => new Map<string, boolean>())
  const [drag, setDrag] = useState<{ from: string; to: string } | null>(null)
  const list = useRef<HTMLOListElement>(null)
  const labels = new Map(columns.map(({ id, label }) => [id, label]))
  const ids = [...labels.keys()]
  const order = normalizedOrder(ids, draftOrder)
  // Untouched columns follow the owner's latest policy, even after leaving and rejoining the schema.
  const hidden = ids.filter((id) => visibility.get(id) ?? initial.hidden.includes(id))
  const invalid = hidden.length === columns.length
  const canMove = reorderable && order.length > 1

  function setHidden(id: string, value: boolean) {
    const next = new Map(visibility)
    if (value === initial.hidden.includes(id)) next.delete(id)
    else next.set(id, value)
    setVisibility(next)
  }

  function move(from: number, to: number) {
    if (from < 0 || to < 0 || from === to) return
    const row = list.current?.children[from]
    const focused = document.activeElement
    const next = [...order]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    setDraftOrder(next)
    requestAnimationFrame(() => {
      row?.scrollIntoView({ block: 'nearest' })
      // The arrow becomes disabled at either end. Keep focus on the moved column.
      if (focused instanceof HTMLButtonElement && row?.contains(focused)) {
        if (focused.disabled) row.querySelector('input')?.focus({ preventScroll: true })
        else if (document.activeElement === document.body) focused.focus({ preventScroll: true })
      }
    })
  }

  return (
    <Modal
      open
      title={t('table.editColumns', 'Sütunları düzenle')}
      onClose={onClose}
      footer={
        <>
          {canMove && (
            <Button
              className="column-reset"
              variant="ghost"
              size="small"
              icon="rotate-ccw"
              disabled={order.every((id, index) => id === ids[index])}
              onClick={() => setDraftOrder(ids)}
            >
              {t('table.resetOrder', 'Sırayı sıfırla')}
            </Button>
          )}
          <Button onClick={onClose}>{t('table.discard', 'Vazgeç')}</Button>
          <Button variant="primary" disabled={invalid} onClick={() => onApply({ order, hidden })}>
            {t('common.apply', 'Uygula')}
          </Button>
        </>
      }
    >
      {initial.pinned.length > 0 && (
        <p className="hint">
          {t('table.pinHint', 'Sabit sütunlar kendi sıralarıyla solda gösterilir.')}
        </p>
      )}
      <ol ref={list} className="column-editor">
        {order.map((i, index) => (
          <li
            key={i}
            draggable={canMove}
            data-dragging={drag?.from === i || undefined}
            data-drop={
              drag?.to === i && drag.from !== i
                ? order.indexOf(drag.from) < index
                  ? 'after'
                  : 'before'
                : undefined
            }
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = 'move'
              e.dataTransfer.setData('text/plain', labels.get(i)!)
              setDrag({ from: i, to: i })
            }}
            onDragOver={(e) => {
              if (!drag) return
              e.preventDefault()
              if (drag.to !== i) setDrag({ ...drag, to: i })
            }}
            onDrop={(e) => {
              if (!drag) return
              e.preventDefault()
              move(order.indexOf(drag.from), index)
              setDrag(null)
            }}
            onDragEnd={() => setDrag(null)}
          >
            {canMove && <Icon name="grip-vertical" className="muted" />}
            <Checkbox
              label={labels.get(i)}
              checked={!hidden.includes(i)}
              onChange={(e) => setHidden(i, !e.currentTarget.checked)}
            />
            {canMove && (
              <ReorderButtons
                name={labels.get(i)!}
                index={index}
                length={order.length}
                onMove={(target) => move(index, target)}
              />
            )}
          </li>
        ))}
      </ol>
      {invalid && (
        <p className="field-error" role="alert">
          {t('table.requireColumn', 'En az bir sütun seçin.')}
        </p>
      )}
    </Modal>
  )
}
