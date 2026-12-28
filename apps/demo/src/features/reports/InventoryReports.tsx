import { Card, DateRange, EmptyState, Grid, Link, Select, Stack, StatCard, Table } from '@defter/ui'
import { useState, type ReactNode } from 'react'
import DemoLink from '../../app/DemoLink'
import { useDemo } from '../../app/Demo'
import { itemTable, pathFor, single, title } from '../../domain/navigation'
import { amountSum, calc, caption, rnd, today } from '../../domain/values'
import { q } from '../../domain/inventory'
import { ReportHeader } from './ReportHeader'

type Model = ReturnType<typeof useDemo>
type Period = { from: string; to: string }
type Display = {
  heading: string
  headers: string[]
  rows: string[][]
  numeric: number[]
  totals: string[]
  render?: (r: string[], i: number) => ReactNode[]
  extra?: ReactNode
  note?: string
}

const range = ({ from, to }: Period, fmt: Model['fmt']) =>
  (from ? fmt(from) : 'Açılış') + ' – ' + (to ? fmt(to) : 'Bugün')

function ledger(m: Model, item: string, dates: Period): Display {
  const { books, fmt, get } = m
  const p = get(itemTable, item)
  const data = p ? books.stockEntries(p.id, dates.to || today()) : []
  const qty = books.quantity
  let balance = 0,
    plus = 0,
    minus = 0
  const body: string[][] = []
  const links: string[] = []
  for (const x of data) {
    balance = q(balance + x.qty)
    if (x.date === '0001-01-01' || x.date < dates.from) continue
    plus += Math.max(x.qty, 0)
    minus += Math.max(-x.qty, 0)
    links.push(pathFor(x.table, x.id))
    body.push([
      fmt(x.date),
      single(x.table),
      x.ref || 'Belge',
      x.description || '',
      x.qty > 0 ? qty(x.qty) : '',
      x.qty < 0 ? qty(-x.qty) : '',
      qty(balance),
    ])
  }
  if (p) body.unshift(['Devir', '', '', '', '', '', qty(q(balance - plus + minus))])
  return {
    heading: caption(p) + ' · ' + (p?.unit || '') + ' · ' + range(dates, fmt),
    headers: ['Tarih', 'İşlem', 'Referans', 'Açıklama', 'Giriş', 'Çıkış', 'Bakiye'],
    rows: body,
    numeric: [4, 5, 6],
    render: (row, i) =>
      i ? row.map((v, j) => (j === 2 ? <DemoLink path={links[i - 1]}>{v}</DemoLink> : v)) : row,
    totals: ['Toplam', '', '', '', qty(plus), qty(minus), qty(balance)],
  }
}

const months = 'Oca Şub Mar Nis May Haz Tem Ağu Eyl Eki Kas Ara Toplam'.split(' ')
type Mode = 'qty' | 'amount' | 'net'
function monthly(m: Model, item: string, year: string, mode: Mode): Display {
  const { rows, books, num } = m
  const amount = mode !== 'qty'
  const data = rows(itemTable)
    .filter((p) => p.kind !== 'service' && (!item || p.id === item))
    .map((p) => ({ p, values: Array<number>(13).fill(0) }))
  const index = new Map(data.map((x) => [x.p.id, x]))
  for (const [k, sign] of [
    ['sales-invoices', 1],
    ['credit-notes', -1],
  ] as const) {
    for (const r of rows(k)) {
      if (r.date?.slice(0, 4) !== year) continue
      const month = Number(r.date.slice(5, 7)) - 1
      for (const line of r.lines || []) {
        const row = index.get(line.item || '')
        if (!row) continue
        const n =
          sign *
          (mode === 'qty'
            ? line.qty || 0
            : Math.round(rnd(calc([line], r.globalDiscount)[mode] * (r.rate || 1)) * 100))
        row.values[month] += n
        row.values[12] += n
      }
    }
  }
  function units(i: number) {
    const totals = new Map<string, number>()
    for (const { p, values } of data) {
      const unit = p.unit || ''
      totals.set(unit, q((totals.get(unit) || 0) + values[i]))
    }
    return [...totals].map(([u, n]) => books.quantity(n) + ' ' + u).join('\n')
  }
  const format = (v: number) => (amount ? num(v / 100) : books.quantity(v))
  return {
    heading:
      year +
      ' · ' +
      (amount ? 'TL · KDV ' + (mode === 'amount' ? 'dâhil' : 'hariç') : 'Miktar') +
      ' · Satış iadeleri düşüldü',
    headers: ['Ürün', 'Birim', ...months],
    numeric: months.map((_, i) => i + 2),
    rows: data.map((x) => [caption(x.p), x.p.unit || '', ...x.values.map(format)]),
    render: (r, i) => [
      <Link href={'/reports/stock-ledger?item=' + data[i].p.id}>{r[0]}</Link>,
      ...r.slice(1),
    ],
    totals: [
      'Toplam',
      '',
      ...months.map((_, i) => (amount ? format(data.reduce((s, x) => s + x.values[i], 0)) : units(i))),
    ],
  }
}

function overview({ rows, fmt, money, num }: Model, dates: Period): Display {
  const data: string[][] = []
  function append(label: string, t: string, sign = 1, kind?: string, direction?: string) {
    const list = rows(t).filter(
      (r) =>
        r.date &&
        r.date >= dates.from &&
        (!dates.to || r.date <= dates.to) &&
        (!kind || (r.kind === kind && r.direction === direction)),
    )
    const total = sign * amountSum(list, (x) => x.amount)
    data.push([label, num(list.length, 0), money(total)])
    return total
  }
  const sales =
    append('Satış faturaları', 'sales-invoices') + append('Satış iadeleri', 'credit-notes', -1)
  const buys =
    append('Alış faturaları', 'purchase-invoices') + append('Alış iadeleri', 'debit-notes', -1)
  const cash = append('Tahsilatlar', 'receipts') - append('Ödemeler', 'payments')
  for (const kind of ['Çek', 'Senet'])
    for (const d of ['in', 'out'])
      append((d === 'in' ? 'Alınan ' : 'Verilen ') + kind.toLocaleLowerCase('tr'), 'papers', 1, kind, d)
  return {
    heading: range(dates, fmt) + ' · KDV dâhil',
    headers: ['İşlem', 'Belge', 'Tutar'],
    rows: data,
    numeric: [1, 2],
    totals: ['Tahsilat − ödeme', '', money(cash)],
    extra: (
      <Grid variant="stats">
        <StatCard label="Net satış" value={money(sales)} />
        <StatCard label="Net alış" value={money(buys)} />
      </Grid>
    ),
    note: 'Tahsilat ve ödemelere çek, senet, ciro ve ters kayıtlar dâhildir. Son dört satır ilk kayıt tarihine göre brüt tutarları gösterir.',
  }
}

export default function InventoryReports() {
  const m = useDemo()
  const {
    route: { key, query },
    company,
    rows,
    choices,
  } = m
  const byMonth = key === 'product-monthly'
  const isLedger = key === 'stock-ledger'
  const items = choices(itemTable, 'Tümü', (r) => r.kind !== 'service')
  const current = today().slice(0, 4)
  const years = [
    ...new Set([
      current,
      ...['sales-invoices', 'credit-notes'].flatMap((k) =>
        rows(k).map((r) => r.date?.slice(0, 4) || current),
      ),
    ]),
  ]
    .sort()
    .reverse()
  const [year, setYear] = useState(current)
  const [mode, setMode] = useState<Mode>('qty')
  const [item, setItem] = useState(query.get('item') || (isLedger ? items[1]?.[0] : '') || '')
  const [dates, setDates] = useState({
    from: company.period?.from || '',
    to: company.period?.to || today(),
  })
  const invalid = !byMonth && !!dates.to && dates.from > dates.to
  const report = byMonth
    ? monthly(m, item, year, mode)
    : isLedger
      ? ledger(m, item, dates)
      : overview(m, dates)
  return (
    <>
      <ReportHeader id={key} />
      <Card title="Rapor filtreleri" className="no-print">
        <Stack variant="filters">
          {byMonth && (
            <Select
              label="Yıl"
              fieldWidth="small"
              options={years}
              value={year}
              onChange={(e) => setYear(e.target.value)}
            />
          )}
          {(byMonth || isLedger) && (
            <Select
              label="Ürün"
              options={byMonth ? items : items.slice(1)}
              value={item}
              onChange={(e) => setItem(e.target.value)}
            />
          )}
          {byMonth ? (
            <Select
              label="Gösterim"
              fieldWidth="small"
              options={[
                ['qty', 'Miktar'],
                ['net', 'Tutar · KDV hariç'],
                ['amount', 'Tutar · KDV dâhil'],
              ]}
              value={mode}
              onChange={(e) => setMode(e.target.value as Mode)}
            />
          ) : (
            <DateRange value={dates} onChange={setDates} />
          )}
        </Stack>
      </Card>
      {invalid || !report.rows.length ? (
        <EmptyState title={invalid ? 'Tarih aralığını kontrol edin.' : 'Stok ürünü bulunamadı.'} />
      ) : (
        <>
          {report.extra}
          <Card title={report.heading} padded={false}>
            <Table
              label={title(key)}
              headers={report.headers}
              rows={report.render ? report.rows.map(report.render) : report.rows}
              totals={report.totals}
              numeric={report.numeric}
            />
          </Card>
          {report.note && <p className="hint">{report.note}</p>}
        </>
      )}
    </>
  )
}
