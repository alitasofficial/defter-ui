import { useLayoutEffect, type ReactNode } from 'react'
import { useDefter } from '../provider.js'
import { Checkbox } from './fields.js'
import { Icon } from './Icon.js'
import { Link } from './Link.js'
import type { DataTableProps, TableSummary, TableView } from './DataTable.js'
import type { TableColumn } from './dataTableColumns.js'
import { blank, summaryData } from './dataTableOutput.js'
import { ColumnResizer, useColumnSizing } from './dataTableSizing.js'
import { TableBody, windowOptions } from './dataTableWindow.js'

interface GridProps<T> {
  table: DataTableProps<T>
  view: TableView
  columns: TableColumn<T>[]
  rows: T[]
  summary: TableSummary<T>
  totalLabel: string
  opening?: string
  showTotals: boolean
  printing: boolean
  selectable: boolean
  selected: Set<string>
  toggle?: (rows: T[], value: boolean) => void
  onSort?: (column: TableColumn<T>) => void
  onPin?: (column: TableColumn<T>) => void
  onResize?: (column: TableColumn<T>, width: number) => void
  empty: ReactNode
}

export function DataTableGrid<T>({
  table,
  view,
  columns,
  rows,
  summary,
  totalLabel,
  opening,
  showTotals,
  printing,
  selectable,
  selected,
  toggle,
  onSort,
  onPin,
  onResize,
  empty,
}: GridProps<T>) {
  const { t } = useDefter()
  const { rowKey, label, renderSummary } = table
  // Preserve the original detail link in ordinary prints. A restricted export
  // must not leak an identifier in a PDF annotation outside its allowed columns.
  const rowHref = printing && table.output?.print !== undefined ? undefined : table.rowHref
  const sized = !printing && (!!onResize || columns.some((c) => c.pinned || c.sized))
  const { ref, width, offsets, inset, colgroup } = useColumnSizing(
    columns,
    !printing,
    sized,
    selectable,
    !!rowHref,
  )
  const virtual = windowOptions(!printing ? table.virtualize : undefined)
  const queryKey =
    virtual &&
    JSON.stringify([view.page, view.size, view.sort, view.dir, view.q, view.filters, view.from, view.to])
  useLayoutEffect(() => {
    if (queryKey && ref.current) ref.current.scrollTop = 0
  }, [queryKey, ref])
  const colSpan = columns.length + Number(selectable) + Number(!!rowHref)
  const linkIndex = columns.findIndex((c) => c.link)
  const all =
    selectable &&
    rows.length > 0 &&
    selected.size >= rows.length &&
    rows.every((row) => selected.has(rowKey(row)))
  const firstRow = 2 + Number(!!opening)
  const selectPinned = selectable && !!offsets.size
  const customSummary = renderSummary && !(printing && table.output?.print !== undefined)

  function summaryRow(openingRow = false) {
    const { values, labelAt } = summaryData(
      columns,
      summary.rows,
      view.from,
      openingRow ? opening! : totalLabel,
      openingRow,
    )
    const nextValue = values.findIndex((v, i) => i > labelAt && !blank(v))
    const end = nextValue < 0 ? values.length : nextValue
    const caption = openingRow ? (
      opening
    ) : (
      <>
        {totalLabel}{' '}
        <span className="summary-count">
          · {summary.rows.length} {t('table.records', 'kayıt')}
        </span>
      </>
    )
    return (
      <tr
        className={openingRow ? 'opening-row' : ''}
        aria-rowindex={virtual ? (openingRow ? 2 : firstRow + rows.length) : undefined}
      >
        {selectable && labelAt !== 0 && <td />}
        {values.map((v, i) => {
          if (i === labelAt)
            return (
              <td key={i} colSpan={end - i + Number(selectable && i === 0)}>
                {caption}
              </td>
            )
          if (i > labelAt && i < end) return null
          return (
            <td key={i} className="right money">
              {labelAt < 0 && i === 0 && <div>{caption}</div>}
              {v}
            </td>
          )
        })}
        {rowHref && <td className="no-print" />}
      </tr>
    )
  }

  function renderRow(row: T, index: number) {
    const key = rowKey(row)
    const href = rowHref?.(row)
    return (
      <tr
        key={virtual ? 'record:' + key : key}
        data-record={virtual ? index : undefined}
        aria-rowindex={virtual ? firstRow + index : undefined}
        style={virtual && { height: virtual.rowHeight }}
        data-url={href}
        data-checked={(selectable && selected.has(key)) || undefined}
        onClick={(e) => {
          if (
            !href ||
            e.defaultPrevented ||
            (e.target as Element).closest(
              '.select-cell,a,input,button,select,textarea,label,[contenteditable]',
            ) ||
            window.getSelection()?.toString()
          )
            return
          const link = e.currentTarget.querySelector<HTMLAnchorElement>('a[data-main-link]')
          link?.dispatchEvent(new MouseEvent('click', e.nativeEvent))
        }}
      >
        {selectable && (
          <td className="select-cell" data-pinned={selectPinned || undefined}>
            <label>
              <Checkbox
                checked={selected.has(key)}
                disabled={!toggle}
                aria-label={
                  t('table.selectRow', 'Kaydı seç') + ' · ' + (columns[linkIndex]?.get(row) ?? key)
                }
                onChange={(e) => toggle?.([row], e.target.checked)}
              />
            </label>
          </td>
        )}
        {columns.map((c, i) => {
          const content = c.render ? c.render(row) : (c.get(row) ?? '—')
          return (
            <td
              key={c.id}
              className={
                c.numeric ? 'right money' : c.nowrap ? 'money' : c.link ? 'list-ref' : 'list-text'
              }
              data-pinned={offsets.has(c.id) || undefined}
              style={offsets.has(c.id) ? { left: offsets.get(c.id) } : undefined}
            >
              {href && i === linkIndex ? (
                <Link data-main-link href={href}>
                  {content === '' || content == null ? t('table.detail', 'Detay') : content}
                </Link>
              ) : (
                content
              )}
            </td>
          )
        })}
        {rowHref && (
          <td className="arrow no-print">
            {href &&
              (linkIndex < 0 ? (
                <Link href={href} data-main-link aria-label={t('table.openDetail', 'Detayı aç')}>
                  <Icon name="chevron-right" size="small" />
                </Link>
              ) : (
                <Icon name="chevron-right" size="small" />
              ))}
          </td>
        )}
      </tr>
    )
  }

  return (
    <div
      ref={ref}
      className="table-wrap"
      role="region"
      aria-label={label}
      tabIndex={0}
      data-virtual={!!virtual || undefined}
      style={{ maxHeight: virtual?.height, scrollPaddingLeft: inset }}
    >
      <table
        className="data-table"
        aria-label={label}
        aria-rowcount={virtual ? rows.length + firstRow - 1 + Number(showTotals) : undefined}
        data-sized={sized || undefined}
        style={width ? { width } : undefined}
      >
        {colgroup}
        <thead>
          <tr aria-rowindex={virtual ? 1 : undefined}>
            {selectable && (
              <th scope="col" className="select-cell" data-pinned={selectPinned || undefined}>
                <label>
                  <Checkbox
                    aria-label={t('table.selectPage', 'Sayfadakileri seç')}
                    checked={all}
                    disabled={!toggle || !rows.length}
                    indeterminate={!all && !!selected.size && rows.some((x) => selected.has(rowKey(x)))}
                    onChange={(e) => toggle?.(rows, e.target.checked)}
                  />
                </label>
              </th>
            )}
            {columns.map((c) => {
              const pinLabel = c.label + ' · ' + t('table.pin', 'Sütunu sabitle')
              return (
                <th
                  key={c.id}
                  scope="col"
                  className={c.numeric ? 'right' : ''}
                  data-pinned={offsets.has(c.id) || undefined}
                  style={offsets.has(c.id) ? { left: offsets.get(c.id) } : undefined}
                  aria-sort={
                    view.sort === c.index ? (view.dir === 1 ? 'ascending' : 'descending') : undefined
                  }
                >
                  {printing ? (
                    c.label
                  ) : (
                    <>
                      <button
                        type="button"
                        className="dt-sort"
                        disabled={!onSort}
                        onClick={() => onSort?.(c)}
                      >
                        {c.label}
                        {view.sort === c.index && (
                          <Icon name={view.dir === 1 ? 'arrow-up' : 'arrow-down'} size={12} />
                        )}
                      </button>
                      {onPin && (
                        <button
                          type="button"
                          className="dt-pin no-print"
                          aria-pressed={c.pinned}
                          title={c.pinned ? t('table.unpin', 'Sabitlemeyi kaldır') : pinLabel}
                          aria-label={pinLabel}
                          onClick={(event) => {
                            const trigger = event.currentTarget
                            onPin(c)
                            // Reordering may detach the focused header in the browser.
                            requestAnimationFrame(() => {
                              if (trigger.isConnected && document.activeElement === document.body)
                                trigger.focus()
                            })
                          }}
                        >
                          <Icon name="lock-keyhole" size="small" />
                        </button>
                      )}
                      {onResize && <ColumnResizer column={c} onResize={(width) => onResize(c, width)} />}
                    </>
                  )}
                </th>
              )
            })}
            {rowHref && (
              <th className="arrow no-print" scope="col" aria-label={t('table.details', 'Ayrıntı')} />
            )}
          </tr>
        </thead>
        <TableBody
          rows={rows}
          colSpan={colSpan}
          options={virtual}
          opening={opening && summaryRow(true)}
          empty={empty}
          renderRow={renderRow}
        />
        {showTotals && (
          <tfoot>
            {customSummary ? (
              <tr aria-rowindex={virtual ? firstRow + rows.length : undefined}>
                <td className="dt-summary" colSpan={colSpan}>
                  {renderSummary(summary)}
                </td>
              </tr>
            ) : (
              summaryRow()
            )}
          </tfoot>
        )}
      </table>
    </div>
  )
}
