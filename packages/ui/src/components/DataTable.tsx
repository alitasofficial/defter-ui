import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { useDefter } from '../provider.js'
import { csv } from '../utils.js'
import {
  Button,
  Card,
  defaultPageSizes,
  EmptyState,
  pageBounds,
  Pagination,
  type PageSize,
} from './primitives.js'
import { Select, SearchInput, type Option } from './fields.js'
import { ColumnEditor, type ColumnLayout } from './ColumnEditor.js'
import { ScopedCopyButton } from './CopyButton.js'
import { DateRangePicker, type DateRangeSelection } from './DateRangePicker.js'
import { resolveSort, useTableColumns, type TableColumnState } from './dataTableColumns.js'
import { tableResults, useTableSelection } from './dataTableData.js'
import { DataTableGrid } from './dataTableGrid.js'
import {
  copyText,
  outputGrid,
  outputScope,
  planOutput,
  reportOutput,
  useExportAction,
  usePrint,
  type OutputPlan,
  type TableOutput,
  type TableOutputKind,
  type TableOutputOptions,
} from './dataTableOutput.js'
import type { TableVirtualization } from './dataTableWindow.js'

export type { TableColumnState, TableOutput, TableOutputKind, TableOutputOptions, TableVirtualization }

type Scalar = string | number | null | undefined
export interface Column<T> {
  /** Stable, unique key. Omitted IDs retain the legacy index-based meaning. */
  id?: string
  width?: number
  minWidth?: number
  maxWidth?: number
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
  /** Takes precedence over the index for persisted sorting. */
  sortId?: string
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
export interface TableHeaderActions<T> extends TableActions<T> {
  selectedKeys: string[]
  clearSelection: () => void
  canExportCsv: boolean
}
export interface TableSummary<T> {
  /** Loaded selection if present; otherwise filtered rows. During printing, the output rows. */
  rows: T[]
  selected: T[]
  selectedKeys: string[]
  pageRows: T[]
  columnIds: string[]
  total: number
  view: TableView
  server: boolean
}
export interface TableServer {
  /** Count after applying search, date and filters; rows contains exactly one page. */
  total: number
  loading?: boolean
  error?: ReactNode
  dateFilter?: boolean
  filters?: readonly Omit<DataFilter<never>, 'match'>[]
  /** Query changes, out-of-range page corrections and explicit retries, not opening the filter panel. */
  onRequest?: (view: TableView) => void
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
  header?: (actions: TableHeaderActions<T>) => ReactNode
  initialSelectedKeys?: readonly string[]
  selectedKeys?: readonly string[]
  onSelectionChange?: (keys: string[], loadedRows: T[]) => void
  renderSummary?: (summary: TableSummary<T>) => ReactNode
  output?: Partial<Record<TableOutputKind, TableOutputOptions | false>>
  onOutput?: (output: TableOutput) => void
  server?: TableServer
  virtualize?: TableVirtualization
  resizable?: boolean
  pinnable?: boolean
  initialColumnState?: Partial<TableColumnState>
  columnState?: Partial<TableColumnState>
  onColumnStateChange?: (state: TableColumnState) => void
  above?: (rows: T[]) => ReactNode
  footer?: ReactNode
  initialView?: TableView
  view?: TableView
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

function numericSize(value: PageSize) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

export function DataTable<T>(props: DataTableProps<T>) {
  const {
    label,
    rows,
    columns,
    rowKey,
    date,
    getToday,
    dateLabel,
    dateLabels,
    pageSize = 25,
    selectable: selection,
    onRemove,
    header,
    above,
    footer,
    initialView,
    view: controlledView,
    onViewChange,
    server,
    openingLabel,
    exportTotals = false,
    emptyAction,
    output,
    onOutput,
    resizable,
    pinnable,
  } = props
  const { t, locale } = useDefter()
  const filters = server?.filters ?? props.filters ?? []
  const dateFilter = !!date || !!server?.dateFilter
  const [localView, setLocalView] = useState<TableView>(
    () =>
      initialView ?? {
        q: '',
        sort: -1,
        dir: 1,
        page: 1,
        size: pageSize,
        expanded: false,
        from: '',
        to: '',
        filters: {},
      },
  )
  const [editingColumns, setEditingColumns] = useState(false)
  const id = useId()
  const { state, shown, resolved, change, canEdit, canMove, editable } = useTableColumns(props)
  const visible = shown.length > 0
  const saved = controlledView ?? localView
  const size = saved.size === 'all' && !server ? 'all' : numericSize(saved.size) ? saved.size : 25
  const view = resolveSort({ ...saved, size }, columns, shown)
  const readOnly = controlledView !== undefined && !onViewChange
  const invalid = !!(view.to && view.from > view.to)
  const active = Object.values(view.filters).some(Boolean)
  const filtered = view.q || active || (dateFilter && (view.from || view.to))
  const ready = visible && !invalid && !server?.loading && !server?.error
  const results = ready ? tableResults(props, view, locale) : []
  const total = server
    ? Number.isSafeInteger(server.total) && server.total >= 0
      ? server.total
      : 0
    : results.length
  const { current: page, start, end } = pageBounds(view.page, size, total)
  const pageRows = server ? results : results.slice(start, end)
  const lastCorrection = useRef<string | null>(null)
  useEffect(() => {
    if (!server || !ready || readOnly || server.total !== total) return
    // Do not repeat a correction while the owner is still supplying the same out-of-range query.
    const correction = view.page > page ? JSON.stringify([{ ...view, expanded: false }, page]) : null
    if (lastCorrection.current === correction) return
    lastCorrection.current = correction
    if (correction) update({ page })
  })
  const sizes = [
    ...new Set([...defaultPageSizes, pageSize, size].filter((n): n is number => numericSize(n))),
  ].sort((a, b) => a - b)
  const {
    selectable,
    selected,
    checked,
    toggle,
    clear: clearSelection,
    toggleSelection,
    editable: canSelect,
  } = useTableSelection(props, results, visible)
  const opening = ready && (!server || !start) ? openingLabel?.(view.from) : undefined
  const context = {
    shown,
    results,
    pageRows,
    checked,
    selectedCount: selected.size,
    hasOpening: !!opening,
    firstPage: !start,
    server: !!server,
    exportTotals,
  }
  const csvPlan = planOutput('csv', output?.csv, context)
  const copyPlan = planOutput('copy', output?.copy, context)
  const printPlan = planOutput('print', output?.print, context)
  const report = { onOutput, rowKey, view, total, server: !!server }
  const exportCsv = useExportAction(() => {
    if (!csvPlan.enabled) return
    csv(label, grid(csvPlan))
    reportOutput(csvPlan, report)
  })
  const printing = usePrint(() => reportOutput(printPlan, report))
  const columnControls = columns.length > 0 && canEdit && (
    <>
      <Button icon="columns-3" size="small" onClick={() => setEditingColumns(true)}>
        {t('table.columns', 'Sütunlar')}
      </Button>
      {editingColumns && (
        <ColumnEditor
          columns={resolved}
          initial={state}
          reorderable={canMove}
          onApply={(next) => {
            if (next.hidden.includes(resolved[view.sort]?.id))
              update({ sort: -1, sortId: undefined, dir: 1, page: 1 })
            change(next)
            setEditingColumns(false)
          }}
          onClose={() => setEditingColumns(false)}
        />
      )}
    </>
  )

  // No row preparation, custom slots, actions or summaries when every column is hidden.
  if (!visible)
    return (
      <Card className="list-panel" padded={false} aria-label={label}>
        <EmptyState title={t('table.noColumns', 'Görünür sütun yok')} action={columnControls} />
      </Card>
    )
  if (printing && !printPlan.enabled) return null

  const rendered = printing ? printPlan.columns : shown
  const slice = printing ? printPlan.rows : pageRows
  const summary: TableSummary<T> = {
    rows: printing ? slice : selected.size ? checked : results,
    selected: checked,
    selectedKeys: [...selected],
    pageRows,
    columnIds: rendered.map((c) => c.id),
    total,
    view,
    server: !!server,
  }
  const restrictedPrint = output?.print !== undefined
  const partial = selected.size > checked.length
  const selectionNotice = !server && !output ? t('table.selectionScope', ' (CSV, kopya, yazdırma)') : ''
  const noRows = (
    <EmptyState
      title={
        invalid
          ? t('table.dateInvalid', 'Tarih aralığını kontrol edin.')
          : rows.length || filtered
            ? t('table.noResults', 'Eşleşen kayıt yok')
            : t('table.empty', 'Henüz kayıt yok')
      }
      action={
        filtered && !readOnly ? (
          <Button onClick={clear}>{t('table.clearFilters', 'Filtreleri temizle')}</Button>
        ) : (
          emptyAction
        )
      }
    />
  )

  function update(patch: Partial<TableView>, reset = false) {
    if (readOnly) return
    const next = { ...view, ...patch }
    if (reset) {
      next.page = 1
      clearSelection()
    }
    if (controlledView === undefined) setLocalView(next)
    onViewChange?.(next)
    if (patch.expanded === undefined && !(next.to && next.from > next.to)) server?.onRequest?.(next)
  }
  function clear() {
    update({ q: '', from: '', to: '', period: undefined, filters: {} }, true)
  }
  function totalLabel(scope: TableOutput['scope']) {
    return scope === 'selected'
      ? t('table.selectedTotal', 'Seçim toplamı')
      : (props.summaryLabel ??
          (scope === 'page' ? t('table.pageTotal', 'Sayfa toplamı') : t('table.total', 'Toplam')))
  }
  function grid(plan: OutputPlan<T>) {
    return outputGrid(plan, view.from, opening ?? '', totalLabel(plan.scope))
  }
  function resizePage(size: PageSize) {
    update({ size, page: 1 })
  }
  const pagination = (
    <Pagination
      page={page}
      size={size}
      sizes={sizes}
      total={total}
      onChange={(page) => update({ page })}
      onSizeChange={server || readOnly ? undefined : resizePage}
    />
  )
  const customHeader =
    !printing || !restrictedPrint
      ? header?.({
          selected: checked,
          selectedKeys: [...selected],
          clearSelection,
          exportCsv,
          canExportCsv: csvPlan.enabled,
        })
      : null
  const customAbove = !printing || !restrictedPrint ? above?.(printing ? slice : results) : null

  return (
    <>
      {restrictedPrint ? (
        <div className="dt-custom no-print">
          {customHeader}
          {customAbove}
        </div>
      ) : (
        <>
          {customHeader}
          {customAbove}
        </>
      )}
      <Card
        className={'list-panel' + (restrictedPrint && !printing ? ' dt-print-guard' : '')}
        padded={false}
        aria-busy={server?.loading || undefined}
        title={
          <SearchInput
            size="small"
            label={t('table.search', 'Listede ara')}
            placeholder={t('table.searchPlaceholder', 'Listede ara…')}
            value={view.q}
            readOnly={readOnly}
            onChange={(e) => update({ q: e.target.value }, true)}
          />
        }
        extra={
          <>
            {selectable && (
              <span className="table-selection" aria-live="polite">
                {!printing && selected.size > 0 && (
                  <>
                    {selected.size} {t('table.selected', 'seçili')}
                    {selectionNotice}
                    {partial && (
                      <>
                        {' '}
                        · {checked.length} {t('table.loaded', 'yüklü')}.{' '}
                        {t('table.partial', 'Seçim çıktısı için tüm seçili kayıtlar yüklenmelidir.')}
                      </>
                    )}
                  </>
                )}
              </span>
            )}
            {(dateFilter || filters.length > 0) && (
              <div className="actions table-filters">
                {dateFilter && (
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
                    disabled={readOnly}
                    onClick={() => update({ expanded: !view.expanded })}
                  >
                    {t('table.filter', 'Filtrele')}
                  </Button>
                )}
              </div>
            )}
          </>
        }
        footer={
          <>
            <div className="actions">
              {printing && restrictedPrint ? null : footer}
              {selection === 'toggle' && (
                <Button
                  icon="list-checks"
                  size="small"
                  aria-pressed={selectable}
                  disabled={!canSelect && selected.size > 0}
                  variant={selectable ? 'primary' : 'default'}
                  onClick={toggleSelection}
                >
                  {t('table.selectRows', 'Satır seç')}
                </Button>
              )}
              {!header && csvPlan.columns.length > 0 && (
                <Button icon="download" size="small" disabled={!csvPlan.enabled} onClick={exportCsv}>
                  CSV
                </Button>
              )}
              {columnControls}
              {copyPlan.columns.length > 0 && (
                <ScopedCopyButton
                  label={t('table.copy', 'Kopyala')}
                  disabled={!copyPlan.enabled}
                  text={() => copyText(grid(copyPlan))}
                  scope={() => JSON.stringify(outputScope(copyPlan, rowKey))}
                  onAttempt={() => reportOutput(copyPlan, report)}
                />
              )}
              {canSelect && selected.size > 0 && (
                <Button size="small" onClick={clearSelection}>
                  {t('table.clearSelection', 'Seçimi temizle')}
                </Button>
              )}
              {onRemove && checked.length > 0 && !partial && (
                <Button icon="trash-2" variant="danger" size="small" onClick={() => onRemove(checked)}>
                  {t('table.removeSelected', 'Seçileni sil')}
                </Button>
              )}
            </div>
            {server && !readOnly ? (
              <div className="actions dt-pagination">
                <Select
                  size="small"
                  aria-label={t('pagination.size', 'Sayfa başına kayıt')}
                  value={size}
                  options={sizes}
                  onChange={(e) => resizePage(Number(e.target.value))}
                />
                {pagination}
              </div>
            ) : (
              pagination
            )}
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
                value={Object.hasOwn(view.filters, f.key) ? view.filters[f.key] : ''}
                options={f.options}
                disabled={readOnly}
                onChange={(e) => update({ filters: { ...view.filters, [f.key]: e.target.value } }, true)}
              />
            ))}
            <Button size="small" onClick={clear} disabled={readOnly}>
              {t('common.clear', 'Temizle')}
            </Button>
          </div>
        )}
        {server?.loading ? (
          <div role="status" className="panel-body">
            {t('common.loading', 'Yükleniyor…')}
          </div>
        ) : server?.error ? (
          <div role="alert" className="panel-body actions">
            {server.error}
            {server.onRequest && (
              <Button onClick={() => server.onRequest?.(view)}>
                {t('common.retry', 'Yeniden dene')}
              </Button>
            )}
          </div>
        ) : slice.length || opening ? (
          <DataTableGrid
            table={props}
            columns={rendered}
            rows={slice}
            view={view}
            selected={selected}
            selectable={selectable && !printing}
            toggle={canSelect ? toggle : undefined}
            opening={(printing ? printPlan.includesOpening : !start) ? opening : undefined}
            summary={summary}
            totalLabel={totalLabel(
              printing ? printPlan.scope : selected.size ? 'selected' : server ? 'page' : 'filtered',
            )}
            showTotals={printing ? printPlan.includesTotals : !partial || !!props.renderSummary}
            printing={printing}
            empty={noRows}
            onSort={
              readOnly
                ? undefined
                : (column) =>
                    update({
                      sort: column.index,
                      sortId: columns[column.index].id,
                      dir: view.sort === column.index ? -view.dir : 1,
                      page: 1,
                    })
            }
            onPin={
              pinnable && editable
                ? (column) =>
                    change({
                      pinned: column.pinned
                        ? state.pinned.filter((id) => id !== column.id)
                        : [...state.pinned, column.id],
                    })
                : undefined
            }
            onResize={
              resizable && editable
                ? (column, width) => change({ widths: { ...state.widths, [column.id]: width } })
                : undefined
            }
          />
        ) : (
          noRows
        )}
      </Card>
    </>
  )
}
