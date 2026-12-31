import { useRef, useState } from 'react'
import { Checkbox } from './fields.js'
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
  columns: { label: string }[]
  initial: ColumnLayout
  reorderable: boolean
  onApply: (layout: ColumnLayout) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState(initial)
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null)
  const list = useRef<HTMLOListElement>(null)
  const { order, hidden } = normalizeColumnLayout(columns.length, draft)
  const invalid = hidden.length === columns.length
  const canMove = reorderable && order.length > 1

  function move(from: number, to: number) {
    const row = list.current?.children[from]
    const focused = document.activeElement
    const next = [...order]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    setDraft({ order: next, hidden })
    requestAnimationFrame(() => {
      row?.scrollIntoView({ block: 'nearest' })
      // The arrow becomes disabled at either end. Keep focus on the moved column.
      if (focused instanceof HTMLButtonElement && focused.disabled && row?.contains(focused))
        row.querySelector('input')?.focus({ preventScroll: true })
    })
  }

  return (
    <Modal
      open
      title="Sütunları düzenle"
      onClose={onClose}
      footer={
        <>
          {canMove && (
            <Button
              className="column-reset"
              variant="ghost"
              size="small"
              icon="rotate-ccw"
              disabled={order.every((i, index) => i === index)}
              onClick={() => setDraft({ order: [], hidden })}
            >
              Sırayı sıfırla
            </Button>
          )}
          <Button onClick={onClose}>Vazgeç</Button>
          <Button variant="primary" disabled={invalid} onClick={() => onApply({ order, hidden })}>
            Uygula
          </Button>
        </>
      }
    >
      <ol ref={list} className="column-editor">
        {order.map((i, index) => (
          <li
            key={i}
            draggable={canMove}
            data-dragging={drag?.from === index || undefined}
            data-drop={
              drag?.to === index && drag.from !== index
                ? drag.from < index
                  ? 'after'
                  : 'before'
                : undefined
            }
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = 'move'
              e.dataTransfer.setData('text/plain', columns[i].label)
              setDrag({ from: index, to: index })
            }}
            onDragOver={(e) => {
              if (!drag) return
              e.preventDefault()
              if (drag.to !== index) setDrag({ ...drag, to: index })
            }}
            onDrop={(e) => {
              if (!drag) return
              e.preventDefault()
              move(drag.from, index)
              setDrag(null)
            }}
            onDragEnd={() => setDrag(null)}
          >
            {canMove && <Icon name="grip-vertical" className="muted" />}
            <Checkbox
              label={columns[i].label}
              checked={!hidden.includes(i)}
              onChange={(e) =>
                setDraft({
                  order,
                  hidden: e.target.checked ? hidden.filter((n) => n !== i) : [...hidden, i],
                })
              }
            />
            {canMove && (
              <ReorderButtons
                name={columns[i].label}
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
          En az bir sütun seçin.
        </p>
      )}
    </Modal>
  )
}
