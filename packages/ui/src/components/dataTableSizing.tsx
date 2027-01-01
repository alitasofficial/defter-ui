import { useLayoutEffect, useRef, useState } from 'react'
import { useDefter } from '../provider.js'
import { columnWidth, type TableColumn } from './dataTableColumns.js'

export function ColumnResizer<T>({
  column,
  onResize,
}: {
  column: TableColumn<T>
  onResize: (width: number) => void
}) {
  const { t } = useDefter()
  const { width, minWidth, maxWidth, label } = column
  const [drag, setDrag] = useState<{ pointer: number; x: number; width: number }>()
  const preview = drag?.width ?? width
  const description = label + ' · ' + t('table.width', 'Sütun genişliği')
  return (
    <span
      role="separator"
      aria-orientation="vertical"
      aria-label={description}
      title={description}
      aria-valuemin={minWidth}
      aria-valuemax={maxWidth}
      aria-valuenow={preview}
      aria-valuetext={preview + ' px'}
      tabIndex={0}
      className="dt-resize no-print"
      data-resizing={!!drag || undefined}
      style={drag && { transform: 'translateX(' + (preview - width) + 'px)' }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && drag) {
          event.preventDefault()
          event.currentTarget.releasePointerCapture(drag.pointer)
          setDrag(undefined)
          return
        }
        const step = event.shiftKey ? 32 : 8
        const values: Record<string, number> = {
          ArrowLeft: width - step,
          ArrowRight: width + step,
          Home: minWidth,
          End: maxWidth,
        }
        if (!Object.hasOwn(values, event.key) || drag) return
        event.preventDefault()
        const next = columnWidth(values[event.key], column)
        if (next !== width) onResize(next)
      }}
      onPointerDown={(event) => {
        if (event.button !== 0 || !event.isPrimary) return
        event.preventDefault()
        event.currentTarget.focus()
        event.currentTarget.setPointerCapture(event.pointerId)
        setDrag({ pointer: event.pointerId, x: event.clientX, width })
      }}
      onPointerMove={(event) => {
        if (drag?.pointer !== event.pointerId) return
        setDrag({ ...drag, width: columnWidth(width + event.clientX - drag.x, column) })
      }}
      onPointerUp={(event) => {
        if (drag?.pointer !== event.pointerId) return
        const next = columnWidth(width + event.clientX - drag.x, column)
        setDrag(undefined)
        if (next !== width) onResize(next)
      }}
      onLostPointerCapture={() => setDrag(undefined)}
      onPointerCancel={() => setDrag(undefined)}
    />
  )
}

// The colgroup owns every fixed width. Sticky offsets include the selection column.
const selectionWidth = 44
const detailWidth = 32
export function useColumnSizing<T>(
  shown: TableColumn<T>[],
  active: boolean,
  sized: boolean,
  selectable: boolean,
  detail: boolean,
) {
  const ref = useRef<HTMLDivElement>(null)
  const [available, setAvailable] = useState(0)
  const pinned = shown.some((c) => c.pinned)
  useLayoutEffect(() => {
    const region = ref.current
    if (!active || !pinned || !region) return
    const measure = () => setAvailable(region.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(region)
    return () => observer.disconnect()
  }, [active, pinned])
  let width = selectable ? selectionWidth : 0
  let inset = 0
  const offsets = new Map<string, number>()
  for (const column of shown) {
    // Keep an unobscured strip for scrolling/focusing other columns on narrow screens.
    if (column.pinned && width + column.width <= available - 80) {
      offsets.set(column.id, width)
      inset = width + column.width
    }
    width += column.width
  }
  if (detail) width += detailWidth
  return {
    ref,
    width: sized ? width : undefined,
    inset: inset || undefined,
    offsets,
    colgroup: sized && (
      <colgroup>
        {selectable && <col style={{ width: selectionWidth }} />}
        {shown.map((c) => (
          <col key={c.id} style={{ width: c.width }} />
        ))}
        {detail && <col style={{ width: detailWidth }} />}
      </colgroup>
    ),
  }
}
