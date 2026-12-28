import { Link } from './Link'
import { useEffect, useId, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { csv, norm } from '../utils'
import { Icon } from './Icon'
import { Button, Card, EmptyState, Pagination } from './primitives'
import { Checkbox, Select, SearchInput, type Option } from './fields'
import { Modal } from './overlays'
import { CopyButton } from './CopyButton'
import { DateRange } from './DateRange'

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
export interface TableView {
  q: string
  sort: number
  dir: number
  page: number
  size: number
  expanded: boolean
  from: string
  to: string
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
  dateLabels?: [string, string]
  filters?: DataFilter<T>[]
  pageSize?: number
  selectable?: boolean
  onRemove?: (rows: T[]) => void
  header?: (actions: TableActions<T>) => ReactNode
  above?: (rows: T[]) => ReactNode
  footer?: ReactNode
  initialView?: TableView
  onViewChange?: (view: TableView) => void
  hiddenColumns?: number[]
  onHiddenChange?: (hidden: number[]) => void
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
  dateLabels,
  filters = [],
  pageSize = 25,
  selectable = true,
  onRemove,
  header,
  above,
  footer,
  initialView,
  onViewChange,
  hiddenColumns = [],
  onHiddenChange,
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
  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  const [hidden, setHidden] = useState(hiddenColumns)
  const [pending, setPending] = useState<number[] | null>(null)
  const printing = usePrint()
  const id = useId()
  const indexed = columns.map((c, i) => ({ ...c, i }))
  const visible = indexed.filter((c) => !hidden.includes(c.i))
  const shown = visible.length ? visible : indexed
  const q = norm(view.q)
  const invalid = !!(view.to && view.from > view.to)
  const active = view.from || view.to || Object.values(view.filters).some(Boolean)
  const results = invalid
    ? []
    : rows.filter((row) => {
        const d = date?.(row) || ''
        if (date && ((view.from && d < view.from) || (view.to && d > view.to))) return false
        if (filters.some((f) => view.filters[f.key] && !f.match(row, view.filters[f.key]))) return false
        return !q || norm([search?.(row), ...columns.map((c) => c.get(row))].join(' ')).includes(q)
      })
  const sort = columns[view.sort]
  if (sort && !hidden.includes(view.sort))
    results.sort((a, b) => view.dir * compare(sort.get(a), sort.get(b)))
  const count = results.length
  const page = Math.max(1, Math.min(view.page, Math.ceil(count / view.size)))
  const start = (page - 1) * view.size
  const slice = printing ? results : results.slice(start, start + view.size)
  const checked = selected.size ? results.filter((row) => selected.has(rowKey(row))) : []
  const all = slice.length > 0 && slice.every((row) => selected.has(rowKey(row)))
  const opening = !invalid && openingLabel?.(view.from)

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
    update({ ...base, expanded: view.expanded }, true)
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
  function changeColumns() {
    if (!pending) return
    if (pending.includes(view.sort)) update({ sort: -1, dir: 1 })
    setHidden(pending)
    onHiddenChange?.(pending)
    setPending(null)
  }
  function grid(withTotals = false) {
    const rows = checked.length ? checked : results
    const out: Scalar[][] = [shown.map((c) => c.label)]
    if (opening && !checked.length)
      out.push(shown.map((c, i) => c.opening?.(view.from) ?? (i ? '' : opening)))
    out.push(...rows.map((row) => shown.map((c) => (c.exportValue ?? c.get)(row))))
    if (withTotals && exportTotals)
      out.push(shown.map((c, i) => c.summary?.(rows, view.from) ?? (i ? '' : summaryLabel)))
    return out
  }
  function exportCsv() {
    csv(label, grid(true))
  }
  function summaryRow(openingRow = false) {
    const values = shown.map((c) =>
      openingRow ? c.opening?.(view.from) : c.summary?.(results, view.from),
    )
    const first = values.findIndex((x) => x != null && x !== '')
    const skip = first < 0 ? values.length : first
    const span = skip + Number(selectable)
    return (
      <tr className={openingRow ? 'opening-row' : ''}>
        {!!span && (
          <td colSpan={span}>
            {openingRow ? (
              opening
            ) : (
              <>
                {summaryLabel} <span className="summary-count">· {count} kayıt</span>
              </>
            )}
          </td>
        )}
        {values.slice(skip).map((v, i) => (
          <td key={i} className="right money">
            {v}
          </td>
        ))}
        {rowHref && <td className="no-print" />}
      </tr>
    )
  }
  const noRows = (
    <EmptyState
      title={
        invalid ? 'Tarih aralığını kontrol edin.' : rows.length ? 'Eşleşen kayıt yok' : 'Henüz kayıt yok'
      }
      action={q || active ? <Button onClick={clear}>Filtreleri temizle</Button> : emptyAction}
    />
  )
  return (
    <>
      {header?.({ selected: checked, exportCsv })}
      {above?.(results)}
      <Card
        className="list-panel"
        padded={false}
        title={
          <span aria-live="polite">
            {count.toLocaleString('tr-TR')} kayıt
            {checked.length > 0 && ' · ' + checked.length + ' seçili'}
          </span>
        }
        extra={
          <div className="filterbar">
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
            <SearchInput
              label="Listede ara"
              placeholder="Listede ara…"
              value={view.q}
              onChange={(e) => update({ q: e.target.value }, true)}
            />
          </div>
        }
        footer={
          <>
            <div className="actions">
              {footer}
              {!header && (
                <Button icon="download" size="small" disabled={!count && !opening} onClick={exportCsv}>
                  CSV
                </Button>
              )}
              <Button icon="columns-3" size="small" onClick={() => setPending(hidden)}>
                Sütunlar
              </Button>
              <CopyButton
                disabled={!count && !opening}
                text={() =>
                  grid()
                    .map((r) => r.map((v) => String(v ?? '').replace(/[\t\r\n]/g, ' ')).join('\t'))
                    .join('\n')
                }
              />
              {onRemove && checked.length > 0 && (
                <Button
                  icon="trash-2"
                  variant="danger"
                  size="small"
                  onClick={() => {
                    onRemove(checked)
                    setSelected(new Set())
                  }}
                >
                  Seçileni sil
                </Button>
              )}
            </div>
            <Pagination
              page={page}
              size={view.size}
              total={count}
              onChange={(page) => update({ page })}
            />
          </>
        }
      >
        <div id={id} hidden={!view.expanded} className="panel-body filterbar advanced-filters">
          {date && (
            <DateRange
              labels={dateLabels}
              value={{ from: view.from, to: view.to }}
              onChange={(value) => update(value, true)}
            />
          )}
          {filters.map((f) => (
            <Select
              key={f.key}
              label={f.label}
              value={view.filters[f.key] || ''}
              options={f.options}
              onChange={(e) => update({ filters: { ...view.filters, [f.key]: e.target.value } }, true)}
            />
          ))}
          <Select
            label="Satır"
            value={view.size}
            options={Array.from(new Set([pageSize, 10, 25, 50, 100])).sort((a, b) => a - b)}
            onChange={(e) => update({ size: Number(e.target.value) }, true)}
          />
          <Button size="small" onClick={clear}>
            Temizle
          </Button>
        </div>
        {count || opening ? (
          <div className="table-wrap" role="region" aria-label={label} tabIndex={0}>
            <table className="data-table" aria-label={label}>
              <thead>
                <tr>
                  {selectable && (
                    <th scope="col" className="select-cell">
                      <Checkbox
                        aria-label="Sayfadakileri seç"
                        checked={all}
                        disabled={!slice.length}
                        indeterminate={!all && slice.some((x) => selected.has(rowKey(x)))}
                        onChange={(e) => toggle(slice, e.target.checked)}
                      />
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
                {opening && (printing || !start) && summaryRow(true)}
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
                          (e.target as Element).closest('a,input,button,select,textarea,label') ||
                          window.getSelection()?.toString()
                        )
                          return
                        e.currentTarget.querySelector<HTMLAnchorElement>('a[data-main-link]')?.click()
                      }}
                    >
                      {selectable && (
                        <td className="select-cell">
                          <Checkbox
                            checked={selected.has(k)}
                            aria-label={'Kaydı seç · ' + (shown[linkIndex]?.get(row) || k)}
                            onChange={(e) => toggle([row], e.target.checked)}
                          />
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
                                {content || 'Detay'}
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
                                <Icon name="chevron-right" size={13} />
                              </Link>
                            ) : (
                              <Icon name="chevron-right" size={13} />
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
      <Modal
        open={!!pending}
        onClose={() => setPending(null)}
        title="Sütunları düzenle"
        footer={
          <>
            <Button onClick={() => setPending(null)}>Vazgeç</Button>
            <Button
              variant="primary"
              disabled={pending?.length === columns.length}
              onClick={changeColumns}
            >
              Uygula
            </Button>
          </>
        }
      >
        {pending &&
          indexed.map((c) => (
            <Checkbox
              key={c.i}
              label={c.label}
              checked={!pending.includes(c.i)}
              onChange={(e) =>
                setPending(e.target.checked ? pending.filter((n) => n !== c.i) : [...pending, c.i])
              }
            />
          ))}
        {pending?.length === columns.length && <p className="field-error">En az bir sütun seçin.</p>}
      </Modal>
    </>
  )
}
