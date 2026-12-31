import { Link } from './Link.js'
import { useEffect, useId, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { csv, norm } from '../utils.js'
import { Icon } from './Icon.js'
import {
  Button,
  Card,
  defaultPageSizes,
  EmptyState,
  pageBounds,
  Pagination,
  type PageSize,
} from './primitives.js'
import { Checkbox, Select, SearchInput, type Option } from './fields.js'
import { ColumnEditor, normalizeColumnLayout, type ColumnLayout } from './ColumnEditor.js'
import { CopyButton } from './CopyButton.js'
import { DateRangePicker, type DateRangeSelection } from './DateRangePicker.js'

type Scalar = string | number | null | undefined
export interface Column<T> {
  label: string
  get: (row: T) => Scalar
  render?: (row: T) => ReactNode
  numeric?: boolean
  link?: boolean
  nowrap?: boolean
  summary?: (rows: T[], from: string) => Scalar
  exportValue?: (row: T) => Scalar
  opening?: (from: string) => Scalar
}
export interface DataFilter<T> {
  label: string
  key: string
  options: readonly Option[]
  match: (row: T, value: string) => boolean
}
export interface TableView extends DateRangeSelection {
  q: string
  sort: number
  dir: number
  page: number
  size: PageSize
  expanded: boolean
  filters: Record<string, string>
}
export interface TableActions<T> {
  selected: T[]
  exportCsv: () => void
}
export interface DataTableProps<T> {
  label: string
  rows: T[]
  columns: Column<T>[]
  rowKey: (row: T) => string
  rowHref?: (row: T) => string | undefined
  search?: (row: T) => string
  date?: (row: T) => string | undefined
  /** YYYY-MM-DD for relative date filters. Defaults to the browser's local calendar day. */
  getToday?: () => string
  dateLabel?: string
  dateLabels?: [string, string]
  filters?: DataFilter<T>[]
  pageSize?: PageSize
  selectable?: boolean | 'toggle'
  onRemove?: (rows: T[]) => void
  header?: (actions: TableActions<T>) => ReactNode
  above?: (rows: T[]) => ReactNode
  footer?: ReactNode
  initialView?: TableView
  onViewChange?: (view: TableView) => void
  /** Initial, uncontrolled visibility. Use hiddenColumns instead for a controlled table. */
  initialHiddenColumns?: number[]
  hiddenColumns?: number[]
  onHiddenChange?: (hidden: number[]) => void
  initialColumnOrder?: number[]
  columnOrder?: number[]
  /** Apply visibility and ordering together, using original column indices. */
  onColumnLayoutChange?: (layout: ColumnLayout) => void
  openingLabel?: (from: string) => string
  summaryLabel?: string
  exportTotals?: boolean
  emptyAction?: ReactNode
}
const collator = new Intl.Collator('tr', { numeric: true, sensitivity: 'base' })
function compare(a: Scalar, b: Scalar) {
  return typeof a === 'number' && typeof b === 'number'
    ? a - b
    : collator.compare(String(a ?? ''), String(b ?? ''))
}
function blank(value: Scalar) {
  return value == null || value === ''
}
function usePrint() {
  const [printing, setPrinting] = useState(false)
  useEffect(() => {
    const before = () => flushSync(() => setPrinting(true))
    const after = () => setPrinting(false)
    window.addEventListener('beforeprint', before)
    window.addEventListener('afterprint', after)
    return () => {
      window.removeEventListener('beforeprint', before)
      window.removeEventListener('afterprint', after)
    }
  }, [])
  return printing
}
export function DataTable<T>({
  label,
  rows,
  columns,
  rowKey,
  rowHref,
  search,
  date,
  getToday,
  dateLabel,
  dateLabels,
  filters = [],
  pageSize = 25,
  selectable: selection = false,
  onRemove,
  header,
  above,
  footer,
  initialView,
  onViewChange,
  initialHiddenColumns = [],
  hiddenColumns,
  onHiddenChange,
  initialColumnOrder = [],
  columnOrder,
  onColumnLayoutChange,
  openingLabel,
  summaryLabel = 'Toplam',
  exportTotals = false,
  emptyAction,
}: DataTableProps<T>) {
  const base: TableView = {
    q: '',
    sort: -1,
    dir: 1,
    page: 1,
    size: pageSize,
    expanded: false,
    from: '',
    to: '',
    filters: {},
  }
  const [view, setView] = useState(initialView ?? base)
  const [selecting, setSelecting] = useState(false)
  const selectable = selection === true || (selection === 'toggle' && selecting)
  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  const [localLayout, setLocalLayout] = useState({
    hidden: initialHiddenColumns,
    order: initialColumnOrder,
  })
  const [editingColumns, setEditingColumns] = useState(false)
  const printing = usePrint()
  const id = useId()
  const layout = normalizeColumnLayout(columns.length, {
    hidden: hiddenColumns ?? localLayout.hidden,
    order: columnOrder ?? localLayout.order,
  })
  const { hidden, order } = layout
  const shown = order.filter((i) => !hidden.includes(i)).map((i) => ({ ...columns[i], i }))
  const columnControls = columns.length > 0 &&
    (hiddenColumns === undefined || onHiddenChange || onColumnLayoutChange) && (
      <>
        <Button icon="columns-3" size="small" onClick={() => setEditingColumns(true)}>
          Sütunlar
        </Button>
        {editingColumns && (
          <ColumnEditor
            columns={columns}
            initial={layout}
            reorderable={columnOrder === undefined || !!onColumnLayoutChange}
            onApply={changeColumns}
            onClose={() => setEditingColumns(false)}
          />
        )}
      </>
    )

  // A saved layout can hide every column. Do not prepare rows or expose output actions.
  if (!shown.length) {
    // Discard selection before a filter or data refresh can reuse the same row keys.
    if (selected.size) setSelected(new Set())
    return (
      <Card className="list-panel" padded={false} aria-label={label}>
        <EmptyState title="Görünür sütun yok" action={columnControls} />
      </Card>
    )
  }

  const q = norm(view.q)
  const invalid = !!(view.to && view.from > view.to)
  const dateActive = date && (view.from || view.to)
  const active = Object.values(view.filters).some(Boolean)
  const results = invalid
    ? []
    : rows.filter((row) => {
        if (dateActive) {
          const d = date(row)
          if (!d || (view.from && d < view.from) || (view.to && d > view.to)) return false
        }
        if (filters.some((f) => view.filters[f.key] && !f.match(row, view.filters[f.key]))) return false
        return !q || norm([search?.(row), ...columns.map((c) => c.get(row))].join(' ')).includes(q)
      })
  const sort = columns[view.sort]
  if (sort && !hidden.includes(view.sort))
    results.sort((a, b) => view.dir * compare(sort.get(a), sort.get(b)))
  const count = results.length
  const { current: page, start, end } = pageBounds(view.page, view.size, count)
  const sizes =
    typeof pageSize === 'number' && !defaultPageSizes.includes(pageSize)
      ? [...defaultPageSizes, pageSize].sort((a, b) => a - b)
      : defaultPageSizes
  const checked = selectable && selected.size ? results.filter((row) => selected.has(rowKey(row))) : []
  // onRemove is a request, not a confirmation. Drop keys only after the rows actually disappear.
  if (checked.length < selected.size) setSelected(new Set(checked.map(rowKey)))
  const output = checked.length ? checked : results
  const slice = printing ? output : results.slice(start, end)
  const all = slice.length > 0 && slice.every((row) => selected.has(rowKey(row)))
  const opening = !invalid && openingLabel?.(view.from)
  const totalLabel = checked.length ? 'Seçim toplamı' : summaryLabel

  function update(patch: Partial<TableView>, reset = false) {
    const next = { ...view, ...patch }
    if (reset) {
      next.page = 1
      setSelected(new Set())
    }
    setView(next)
    onViewChange?.(next)
  }
  function clear() {
    update({ q: '', from: '', to: '', period: undefined, filters: {} }, true)
  }
  function toggle(group: T[], value: boolean) {
    const next = new Set(selected)
    group.forEach((row) => {
      const key = rowKey(row)
      if (value) next.add(key)
      else next.delete(key)
    })
    setSelected(next)
  }
  function changeColumns(next: ColumnLayout) {
    if (next.hidden.includes(view.sort)) update({ sort: -1, dir: 1 })
    setLocalLayout(next)
    onHiddenChange?.(next.hidden)
    onColumnLayoutChange?.(next)
    setEditingColumns(false)
  }
  function summaryData(openingRow = false) {
    const values = shown.map((c) =>
      openingRow ? c.opening?.(view.from) : c.summary?.(output, view.from),
    )
    // The first column can itself contain a balance or total.
    const labelAt = values.findIndex(blank)
    if (labelAt >= 0) values[labelAt] = openingRow ? opening || '' : totalLabel
    return { values, labelAt }
  }
  function grid(withTotals = false) {
    const out: Scalar[][] = [shown.map((c) => c.label)]
    if (opening && !checked.length) out.push(summaryData(true).values)
    out.push(...output.map((row) => shown.map((c) => (c.exportValue ?? c.get)(row))))
    if (withTotals && exportTotals) out.push(summaryData().values)
    return out
  }
  function exportCsv() {
    csv(label, grid(true))
  }
  function summaryRow(openingRow = false) {
    const { values, labelAt } = summaryData(openingRow)
    const nextValue = values.findIndex((v, i) => i > labelAt && !blank(v))
    const end = nextValue < 0 ? values.length : nextValue
    const caption = openingRow ? (
      opening
    ) : (
      <>
        {totalLabel} <span className="summary-count">· {output.length} kayıt</span>
      </>
    )
    return (
      <tr className={openingRow ? 'opening-row' : ''}>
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
  const noRows = (
    <EmptyState
      title={
        invalid ? 'Tarih aralığını kontrol edin.' : rows.length ? 'Eşleşen kayıt yok' : 'Henüz kayıt yok'
      }
      action={
        q || active || dateActive ? <Button onClick={clear}>Filtreleri temizle</Button> : emptyAction
      }
    />
  )
  return (
    <>
      {header?.({ selected: checked, exportCsv })}
      {above?.(printing ? output : results)}
      <Card
        className="list-panel"
        padded={false}
        title={
          <SearchInput
            size="small"
            label="Listede ara"
            placeholder="Listede ara…"
            value={view.q}
            onChange={(e) => update({ q: e.target.value }, true)}
          />
        }
        extra={
          <>
            {selectable && (
              <span className="table-selection" aria-live="polite">
                {!printing && checked.length > 0 && `${checked.length} seçili (CSV, kopya, yazdırma)`}
              </span>
            )}
            {(date || filters.length > 0) && (
              <div className="actions table-filters">
                {date && (
                  <DateRangePicker
                    size="small"
                    label={dateLabel}
                    labels={dateLabels}
                    getToday={getToday}
                    value={view}
                    onChange={(value) => update(value, true)}
                  />
                )}
                {filters.length > 0 && (
                  <Button
                    icon="list-filter"
                    size="small"
                    className={active ? 'has-filter' : ''}
                    aria-controls={id}
                    aria-expanded={view.expanded}
                    onClick={() => update({ expanded: !view.expanded })}
                  >
                    Filtrele
                  </Button>
                )}
              </div>
            )}
          </>
        }
        footer={
          <>
            <div className="actions">
              {footer}
              {selection === 'toggle' && (
                <Button
                  icon="list-checks"
                  size="small"
                  aria-pressed={selecting}
                  variant={selecting ? 'primary' : 'default'}
                  onClick={() => setSelecting(!selecting)}
                >
                  Satır seç
                </Button>
              )}
              {!header && (
                <Button icon="download" size="small" disabled={!count && !opening} onClick={exportCsv}>
                  CSV
                </Button>
              )}
              {columnControls}
              <CopyButton
                disabled={!count && !opening}
                text={() =>
                  grid()
                    .map((r) => r.map((v) => String(v ?? '').replace(/[\t\r\n]/g, ' ')).join('\t'))
                    .join('\n')
                }
              />
              {onRemove && checked.length > 0 && (
                <Button icon="trash-2" variant="danger" size="small" onClick={() => onRemove(checked)}>
                  Seçileni sil
                </Button>
              )}
            </div>
            <Pagination
              page={page}
              size={view.size}
              sizes={sizes}
              total={count}
              onChange={(page) => update({ page })}
              onSizeChange={(size) => update({ size, page: 1 })}
            />
          </>
        }
      >
        {filters.length > 0 && (
          <div id={id} hidden={!view.expanded} className="panel-body filterbar advanced-filters">
            {filters.map((f) => (
              <Select
                key={f.key}
                size="small"
                label={f.label}
                value={view.filters[f.key] || ''}
                options={f.options}
                onChange={(e) => update({ filters: { ...view.filters, [f.key]: e.target.value } }, true)}
              />
            ))}
            <Button size="small" onClick={clear}>
              Temizle
            </Button>
          </div>
        )}
        {count || opening ? (
          <div className="table-wrap" role="region" aria-label={label} tabIndex={0}>
            <table className="data-table" aria-label={label}>
              <thead>
                <tr>
                  {selectable && (
                    <th scope="col" className="select-cell">
                      <label>
                        <Checkbox
                          aria-label="Sayfadakileri seç"
                          checked={all}
                          disabled={!slice.length}
                          indeterminate={!all && slice.some((x) => selected.has(rowKey(x)))}
                          onChange={(e) => toggle(slice, e.target.checked)}
                        />
                      </label>
                    </th>
                  )}
                  {shown.map((c) => (
                    <th
                      key={c.i}
                      scope="col"
                      className={c.numeric ? 'right' : ''}
                      aria-sort={
                        view.sort === c.i ? (view.dir === 1 ? 'ascending' : 'descending') : undefined
                      }
                    >
                      <button
                        type="button"
                        onClick={() =>
                          update({ sort: c.i, dir: view.sort === c.i ? -view.dir : 1, page: 1 })
                        }
                      >
                        {c.label}
                        {view.sort === c.i && (
                          <Icon name={view.dir === 1 ? 'arrow-up' : 'arrow-down'} size={12} />
                        )}
                      </button>
                    </th>
                  ))}
                  {rowHref && <th className="arrow no-print" scope="col" aria-label="Ayrıntı" />}
                </tr>
              </thead>
              <tbody>
                {opening && (printing ? !checked.length : !start) && summaryRow(true)}
                {slice.map((row) => {
                  const k = rowKey(row),
                    href = rowHref?.(row)
                  const linkIndex = shown.findIndex((c) => c.link)
                  return (
                    <tr
                      key={k}
                      data-url={href}
                      data-checked={selected.has(k) || undefined}
                      onClick={(e) => {
                        if (
                          !href ||
                          e.defaultPrevented ||
                          (e.target as Element).closest(
                            '.select-cell,a,input,button,select,textarea,label',
                          ) ||
                          window.getSelection()?.toString()
                        )
                          return
                        const link =
                          e.currentTarget.querySelector<HTMLAnchorElement>('a[data-main-link]')
                        link?.dispatchEvent(new MouseEvent('click', e.nativeEvent))
                      }}
                    >
                      {selectable && (
                        <td className="select-cell">
                          <label>
                            <Checkbox
                              checked={selected.has(k)}
                              aria-label={'Kaydı seç · ' + (shown[linkIndex]?.get(row) ?? k)}
                              onChange={(e) => toggle([row], e.target.checked)}
                            />
                          </label>
                        </td>
                      )}
                      {shown.map((c, i) => {
                        const content = c.render ? c.render(row) : (c.get(row) ?? '—')
                        return (
                          <td
                            key={c.i}
                            className={
                              c.numeric
                                ? 'right money'
                                : c.nowrap
                                  ? 'money'
                                  : c.link
                                    ? 'list-ref'
                                    : 'list-text'
                            }
                          >
                            {href && i === linkIndex ? (
                              <Link data-main-link href={href}>
                                {content === '' || content == null ? 'Detay' : content}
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
                              <Link href={href} data-main-link aria-label="Detayı aç">
                                <Icon name="chevron-right" size="small" />
                              </Link>
                            ) : (
                              <Icon name="chevron-right" size="small" />
                            ))}
                        </td>
                      )}
                    </tr>
                  )
                })}
                {!count && (
                  <tr>
                    <td colSpan={shown.length + Number(selectable) + Number(!!rowHref)}>{noRows}</td>
                  </tr>
                )}
              </tbody>
              <tfoot>{summaryRow()}</tfoot>
            </table>
          </div>
        ) : (
          noRows
        )}
      </Card>
    </>
  )
}
