import { demoTables, demoUrl, pathFor, reportGroups, title } from '../../domain/navigation'
import {
  Button,
  Card,
  DateRange,
  EmptyState,
  Grid,
  Link,
  PageHeader,
  SearchInput,
  Select,
  Stack,
  Table,
} from '@defter/ui'
import { useState, type ReactNode } from 'react'
import { useDemo } from '../../app/Demo'
import type { Cell, Fields } from '../../domain/types'
import { amountSum, norm, today } from '../../domain/values'
import { ReportHeader } from './ReportHeader'
import { Statement, FxBalances } from './Statements'

function Home() {
  const [q, setQ] = useState('')
  const groups = Object.entries(reportGroups)
    .map(([group, links]) => ({
      group,
      links: links.filter((k) => norm(group + ' ' + title(k)).includes(norm(q))),
    }))
    .filter((g) => g.links.length)
  return (
    <>
      <PageHeader
        title="Raporlar"
        actions={
          <SearchInput
            label="Rapor ara"
            placeholder="Rapor ara…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        }
      />
      {groups.length ? (
        <Grid variant="reports">
          {groups.map(({ group, links }) => (
            <Card key={group} title={group} padded={false}>
              {links.map((k) => (
                <Link href={demoUrl(k)} key={k}>
                  {title(k)}
                </Link>
              ))}
            </Card>
          ))}
        </Grid>
      ) : (
        <EmptyState
          title="Eşleşen rapor yok"
          action={<Button onClick={() => setQ('')}>Aramayı temizle</Button>}
        />
      )}
    </>
  )
}

function StandardReport() {
  const {
    route: { key: t, query },
    company,
    change,
    toast,
    go,
    books,
    rows,
    choices,
    fmt,
    money,
    num,
    quantities,
  } = useDemo()
  const ledger = t === 'transactions'
  const k = ledger ? 'general-ledger-transactions' : t.replace(/-list$/, '')
  const heading = ledger ? 'İşlemler' : title(t)
  const account = query.get('account')
  function reportFilters(settings: Fields = {}) {
    return {
      from: settings.from ?? company.period?.from ?? '',
      to: settings.to ?? company.period?.to ?? today(),
      account: settings.account || '',
      party: settings.party || '',
    }
  }
  const [filters, setFilters] = useState(() =>
    reportFilters(ledger && account ? { account } : company.filters[t]),
  )
  const [q, setQ] = useState('')
  const invalid = !!filters.to && filters.to < filters.from
  const result = books.report(k, filters.from, filters.to || today(), filters.party, filters.account)
  const list = invalid
    ? []
    : result.rows.filter(
        (r) =>
          (!filters.account || k === 'custom-reports' || r.includes(filters.account)) &&
          (!q || norm(r.join(' ')).includes(norm(q))),
      )
  const refs = new Map<string, string>()
  for (const key of demoTables) for (const r of rows(key)) if (r.ref) refs.set(r.ref, pathFor(key, r.id))
  const stock = k === 'inventory-quantity-summary'
  const numeric = stock ? [3, 4, 5, 6] : result.numeric || []
  const format = (r: Cell[]) =>
    r.map((v, i) =>
      stock && i >= 3 && typeof v === 'number'
        ? books.quantity(v)
        : numeric.includes(i) && typeof v === 'number'
          ? money(v)
          : String(v ?? ''),
    )
  const body = list.map(format)
  const render = (r: string[]): ReactNode[] =>
    r.map((v) => (refs.has(v) ? <Link href={demoUrl(refs.get(v)!)}>{v}</Link> : v))
  let totals: string[] | undefined
  if (stock)
    totals = [
      'Toplam',
      '',
      '',
      ...numeric.map((i) =>
        quantities(
          list,
          (r) => Number(r[i]),
          (r) => String(r[2]),
        ),
      ),
    ]
  else if (result.totals) {
    totals =
      list.length === result.rows.length
        ? format(result.totals)
        : result.headers.map((_, i) =>
            i === 0
              ? 'Toplam'
              : numeric.includes(i) && result.totals?.[i] !== ''
                ? money(amountSum(list, (r) => Number(r[i])))
                : '',
          )
    result.headers.forEach((v, i) => {
      if (['Kayıt sayısı', 'Belge sayısı', 'Fatura sayısı'].includes(v))
        totals![i] = num(
          list.reduce((s, r) => s + Number(r[i]), 0),
          0,
        )
    })
  }
  if (!totals && list.length)
    totals = result.headers.map((_, i) => (i ? '' : 'Toplam · ' + num(list.length, 0) + ' kayıt'))
  const accounts = [
    ...new Set(
      books
        .ledger()
        .map((r) => r.account)
        .concat(filters.account ? [filters.account] : []),
    ),
  ].sort((a, b) => a.localeCompare(b, 'tr'))
  const range = (filters.from ? fmt(filters.from) + ' – ' : '') + fmt(filters.to || today())
  return (
    <>
      <ReportHeader id={t} />
      <Card title="Rapor filtreleri" className="no-print">
        <Stack variant="filters">
          <DateRange value={filters} onChange={(x) => setFilters({ ...filters, ...x })} />
          {/customer|supplier|aged/.test(k) && (
            <Select
              label="Cari"
              options={choices('cariler', 'Tümü')}
              value={filters.party}
              onChange={(e) => setFilters({ ...filters, party: e.target.value })}
            />
          )}
          {/general-ledger|custom-reports/.test(k) && (
            <Select
              label="Hesap"
              options={[['', 'Tümü'], ...accounts]}
              value={filters.account}
              onChange={(e) => setFilters({ ...filters, account: e.target.value })}
            />
          )}
          <Button
            icon="bookmark"
            disabled={invalid}
            onClick={() => {
              change((c) => {
                c.filters[t] = filters
              })
              toast('Bu raporun filtresi kaydedildi.')
            }}
          >
            Filtreyi kaydet
          </Button>
          <Button
            onClick={() => {
              change((c) => {
                delete c.filters[t]
              })
              setFilters(reportFilters())
              setQ('')
              if (query.size) go(t, undefined, true)
            }}
          >
            Temizle
          </Button>
        </Stack>
      </Card>
      <Card
        title={heading + ' · ' + range}
        padded={false}
        extra={
          <SearchInput
            label="Raporda ara"
            placeholder="Raporda ara…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        }
      >
        {list.length ? (
          <Table
            label={heading}
            headers={result.headers}
            rows={body.map(render)}
            numeric={numeric}
            totals={totals}
          />
        ) : (
          <EmptyState
            title={
              invalid
                ? 'Tarih aralığını kontrol edin.'
                : q
                  ? 'Eşleşen kayıt yok.'
                  : 'Bu dönemde kayıt yok.'
            }
          />
        )}
      </Card>
      <p className="hint">
        {num(list.length, 0)} satır · {company.name} · Demo
        {k.includes('inventory') && ' · Hareketli ağırlıklı ortalama maliyet'}
      </p>
    </>
  )
}
export default function Reports() {
  const {
    route: { key },
  } = useDemo()
  if (key === 'reports') return <Home />
  if (key === 'contact-statement') return <Statement />
  if (key === 'fx-balances') return <FxBalances />
  return <StandardReport />
}
