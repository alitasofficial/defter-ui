import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'

/** Opt in only for uniformly sized, read-only rows. Dimensions in CSS pixels. */
export interface TableVirtualization {
  height: number
  rowHeight: number
  overscan?: number
}

export function windowOptions(options?: TableVirtualization) {
  if (!options) return
  const { height, rowHeight, overscan = 4 } = options
  if (![height, rowHeight].every((n) => Number.isFinite(n) && n >= 1)) {
    throw new RangeError('DataTable: virtualize.height and rowHeight must be positive')
  }
  return {
    height,
    rowHeight,
    overscan: Number.isFinite(overscan) ? Math.max(1, Math.floor(overscan)) : 4,
  }
}

/** Scroll updates render only the body, never re-run the search, sort or summaries. */
export function TableBody<T>({
  rows,
  colSpan,
  options,
  opening,
  empty,
  renderRow,
}: {
  rows: T[]
  colSpan: number
  options: ReturnType<typeof windowOptions>
  opening: ReactNode
  empty: ReactNode
  renderRow: (row: T, index: number) => ReactNode
}) {
  const body = useRef<HTMLTableSectionElement>(null)
  const [first, setFirst] = useState(0)
  const [measured, setMeasured] = useState(0)
  const [focused, setFocused] = useState<number>()
  const stride = Math.max(measured, options?.rowHeight ?? 0)
  const length = rows.length
  const height = options?.height
  useLayoutEffect(() => {
    const table = body.current?.parentElement
    const region = table?.parentElement
    if (!region || !table || !height || !stride) return
    const scroll = () => {
      const offset =
        (table.querySelector('thead')?.offsetHeight ?? 0) +
        (body.current?.querySelector<HTMLElement>('.opening-row')?.offsetHeight ?? 0)
      setFirst(Math.floor(Math.max(0, region.scrollTop - offset) / stride))
    }
    const observer = new ResizeObserver(([entry]) => {
      // Density and zoom can make a natural table row taller than the estimate.
      const actual = entry.target.getBoundingClientRect().height
      if (actual > stride) setMeasured(actual)
    })
    const sample = body.current?.querySelector('tr[data-record]')
    if (sample) observer.observe(sample)
    scroll()
    region.addEventListener('scroll', scroll, { passive: true })
    return () => {
      observer.disconnect()
      region.removeEventListener('scroll', scroll)
    }
  }, [height, stride, length])

  const count = options ? Math.ceil(options.height / stride) + 1 + options.overscan * 2 : length
  const start = options ? Math.max(0, Math.min(first - options.overscan, length - count)) : 0
  const end = Math.min(length, start + count)
  function windowRows() {
    const nodes: ReactNode[] = []
    let cursor = 0
    function advance(to: number) {
      if (cursor < to)
        nodes.push(
          <tr key={'spacer:' + cursor} aria-hidden="true" className="dt-spacer">
            <td colSpan={colSpan} style={{ height: (to - cursor) * stride }} />
          </tr>,
        )
      cursor = to
    }
    function append(index: number) {
      advance(index)
      nodes.push(renderRow(rows[index], index))
      cursor++
    }
    // Keep one extra record mounted if a link or checkbox still owns focus.
    if (focused != null && focused < start) append(focused)
    for (let i = start; i < end; i++) append(i)
    if (focused != null && focused >= end && focused < length) append(focused)
    advance(length)
    return nodes
  }
  return (
    <tbody
      ref={body}
      onFocusCapture={
        options
          ? (event) => {
              const row = event.target.closest<HTMLElement>('tr[data-record]')
              if (row) setFocused(Number(row.dataset.record))
            }
          : undefined
      }
      onBlurCapture={options ? () => setFocused(undefined) : undefined}
    >
      {opening}
      {options ? windowRows() : rows.map(renderRow)}
      {!length && (
        <tr>
          <td colSpan={colSpan}>{empty}</td>
        </tr>
      )}
    </tbody>
  )
}
