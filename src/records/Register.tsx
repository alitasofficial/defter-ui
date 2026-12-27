import { useState } from 'react'
import { useDemo, useTableView } from '../app/Demo'
import { DataTable, Button, LinkButton, PageHeader, StatCard, Tabs, type Column } from '../components'
import { accountTable, itemTable, master, pathFor, single, title, trade } from '../domain/navigation'
import { amountSum, calc } from '../domain/values'
import type { Line, Row } from '../domain/types'
import { types } from '../domain/moves'
import { columnsFor, filtersFor } from './columns'
import { BulkEdit, ImportCards } from './Batch'

export default function Register({ table: t }: { table: string }) {
  const m = useDemo()
  const { rows, remove, label, money, toast, fmt } = m
  const [batch, setBatch] = useState<Row[]>([])
  const [importing, setImporting] = useState(false)
  const [tab, setTab] = useState('all')
  const saved = useTableView(t, tab)
  const columns = columnsFor(t, m),
    filters = filtersFor(t, columns, m)
  const records = rows(t).filter(
    (r) => t !== 'contact-moves' || tab === 'all' || (r.balanceType === 'offset') === (tab === 'offset'),
  )
  if (['account-movements', 'party-movements'].includes(t))
    records.sort((a, b) => String(a.date).localeCompare(String(b.date)))
  else if (!master.includes(t)) records.sort((a, b) => (b.date || '').localeCompare(a.date || ''))
  const moves = t === 'contact-moves'
  const newButton = (
    <LinkButton variant="primary" icon="plus" href={'#' + t + '/new'}>
      {moves ? 'Yeni mahsup' : 'Yeni ' + single(t)}
    </LinkButton>
  )
  const hasLines = trade.includes(t) || t === 'journal-entries'
  const canRemove = !['stock-adjustments', 'stock-counts'].includes(t)
  return (
    <>
      <DataTable
        key={tab}
        {...saved}
        label={title(t)}
        rows={records}
        columns={columns}
        filters={filters}
        rowKey={(r) => r.id}
        rowHref={(r) => '#' + pathFor(t, r.id)}
        date={[itemTable, 'cariler', accountTable, 'vehicles'].includes(t) ? undefined : (r) => r.date}
        onRemove={canRemove ? (list) => remove(t, list) : undefined}
        emptyAction={newButton}
        search={(r) =>
          [
            r.ref,
            r.name,
            r.code,
            r.alias,
            r.taxNumber,
            r.group,
            r.currency,
            r.description,
            r.method,
            r.email,
            r.phone,
            fmt(r.date),
            r.date,
            r.due && fmt(r.due),
            label('cariler', r.party),
            label(accountTable, r.bank),
            label('employees', r.employee),
            label('projects', r.project),
            r.amount && money(r.amount),
            ...(r.lines || []).map((l) => label(itemTable, l.item) || l.description),
          ].join(' ')
        }
        header={({ selected, exportCsv }) => (
          <PageHeader
            title={title(t)}
            actions={
              <>
                {[itemTable, 'cariler'].includes(t) && (
                  <Button icon="upload" onClick={() => setImporting(true)}>
                    İçe aktar
                  </Button>
                )}
                {t === itemTable && (
                  <Button
                    icon="pencil"
                    onClick={() => (selected.length ? setBatch(selected) : toast('Önce ürün seçin.'))}
                  >
                    Toplu güncelle
                  </Button>
                )}
                <Button icon="download" onClick={exportCsv}>
                  CSV
                </Button>
                <Button icon="printer" onClick={() => window.print()}>
                  Yazdır
                </Button>
                {moves && (
                  <LinkButton icon="plus" href="#contact-moves/virman">
                    Yeni virman
                  </LinkButton>
                )}
                {newButton}
              </>
            }
          />
        )}
        above={
          moves
            ? (list) => (
                <>
                  <div className="cards">
                    {Object.entries(types).map(([type, name]) => {
                      const group = list.filter((r) => r.balanceType === type)
                      return (
                        <StatCard
                          key={type}
                          label={name + ' · ' + group.length + ' işlem'}
                          value={money(amountSum(group, (r) => r.amount))}
                        />
                      )
                    })}
                  </div>
                  <div className="bordered-tabs">
                    <Tabs
                      label="Hareket türü"
                      value={tab}
                      onChange={setTab}
                      items={[
                        { value: 'all', label: 'Tümü' },
                        { value: 'offset', label: 'Mahsuplar' },
                        { value: 'virman', label: 'Virmanlar' },
                      ]}
                    />
                  </div>
                </>
              )
            : undefined
        }
        footer={
          hasLines && (
            <LinkButton icon="list" size="small" href={'#' + t + '/lines'}>
              Satırlar
            </LinkButton>
          )
        }
        exportTotals={
          moves ||
          [
            'shipments',
            'expenses',
            'account-movements',
            'party-movements',
            'stock-counts',
            'stock-adjustments',
          ].includes(t)
        }
      />
      {moves && <a href="#contact-statement">Cari ekstresi</a>}
      {t === 'shipments' && <a href="#vehicles">Araçlar</a>}
      {importing && <ImportCards table={t} close={() => setImporting(false)} />}
      {!!batch.length && <BulkEdit selected={batch} close={() => setBatch([])} />}
    </>
  )
}

type DocumentLine = { key: string; row: Row; line: Line; amount: number }
export function LineList({ table: t }: { table: string }) {
  const { rows, fx, label, num, money, quantities } = useDemo()
  const saved = useTableView(t + '/lines')
  const journal = t === 'journal-entries'
  const data = rows(t).flatMap((row) =>
    (row.lines || []).map((line, i) => ({
      key: row.id + '-' + i,
      row,
      line,
      amount: journal ? 0 : calc([line], row.globalDiscount).amount,
    })),
  )
  const sums = (list: DocumentLine[]) =>
    [...new Set(list.map((x) => x.row.currency || 'TRY'))]
      .map((cur) =>
        fx.show(
          amountSum(
            list.filter((x) => (x.row.currency || 'TRY') === cur),
            (x) => x.amount,
          ),
          cur,
        ),
      )
      .join('\n')
  const debit = (key: 'debit' | 'credit', label: string): Column<DocumentLine> => ({
    label,
    get: (x) => x.line[key],
    numeric: true,
    render: (x) => money(x.line[key]),
    summary: (list) => money(amountSum(list, (x) => x.line[key])),
  })
  const columns: Column<DocumentLine>[] = [
    { label: 'Referans', link: true, get: (x) => x.row.ref },
    {
      label: journal ? 'Hesap' : 'Ürün',
      get: (x) => (journal ? x.line.account : label(itemTable, x.line.item)),
    },
    { label: 'Açıklama', get: (x) => x.line.description },
  ]
  if (journal) columns.push(debit('debit', 'Borç'), debit('credit', 'Alacak'))
  else
    columns.push(
      {
        label: 'Miktar',
        get: (x) => x.line.qty,
        numeric: true,
        render: (x) => num(x.line.qty, 3) + ' ' + x.line.unit,
        summary: (list) =>
          quantities(
            list,
            (x) => x.line.qty,
            (x) => x.line.unit,
          ),
        exportValue: (x) => num(x.line.qty, 3) + ' ' + x.line.unit,
      },
      {
        label: 'Birim fiyat',
        get: (x) => x.line.price,
        numeric: true,
        render: (x) => fx.show(x.line.price, x.row.currency),
        exportValue: (x) => fx.show(x.line.price, x.row.currency),
      },
      {
        label: 'İndirim',
        get: (x) => x.line.discount || 0,
        numeric: true,
        render: (x) => '%' + num(x.line.discount, 1),
      },
      {
        label: 'KDV',
        get: (x) => x.line.tax || 0,
        numeric: true,
        render: (x) => '%' + num(x.line.tax, 0),
      },
      {
        label: 'Tutar',
        get: (x) => x.amount,
        numeric: true,
        render: (x) => fx.show(x.amount, x.row.currency),
        summary: sums,
        exportValue: (x) => fx.show(x.amount, x.row.currency),
      },
    )
  const heading = title(t) + ' · Satırlar'
  return (
    <DataTable
      columns={columns}
      rows={data}
      label={heading}
      {...saved}
      header={({ exportCsv }) => (
        <PageHeader
          title={heading}
          actions={
            <>
              <Button icon="download" onClick={exportCsv}>
                CSV
              </Button>
              <Button icon="printer" onClick={() => window.print()}>
                Yazdır
              </Button>
            </>
          }
        />
      )}
      search={(x) => [label('cariler', x.row.party), x.line.unit, x.row.currency, x.row.date].join(' ')}
      rowKey={(x) => x.key}
      rowHref={(x) => '#' + pathFor(t, x.row.id)}
      date={(x) => x.row.date}
      exportTotals
    />
  )
}
