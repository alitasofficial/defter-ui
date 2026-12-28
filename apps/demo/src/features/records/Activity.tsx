import { accountTable, demoTables, demoUrl, invoices, pathFor } from '../../domain/navigation'
import { Card, DataTable, Grid, InfoGrid, StatCard, Tabs, type Column } from '@defter/ui'
import { ledgerColumns } from './ledgerColumns'
import { useDemo, useTableView } from '../../app/Demo'
import { amountSum, rowTotal, today } from '../../domain/values'
import { movements, type Movement } from '../../domain/movements'
import type { Row } from '../../domain/types'

export function Activity({ row: x, party = false }: { row: Row; party?: boolean }) {
  const m = useDemo()
  const { fmt, money } = m
  const view = useTableView(party ? 'cari-hareketleri' : 'banka-hareketleri', x.id)
  const { entries, carry } = movements(m, party ? 'cariler' : accountTable, x.id, !party)
  const kinds = Array.from(new Set(entries.map((e) => e.kind))).sort((a, b) => a.localeCompare(b, 'tr'))
  const columns: Column<Movement>[] = [
    { label: 'Tarih', get: (x) => x.date, render: (x) => fmt(x.date), nowrap: true },
    { label: 'Tür', get: (x) => x.kind },
    { label: 'Belge', get: (x) => x.ref, link: true },
    { label: 'Açıklama', get: (x) => x.description },
    ...ledgerColumns<Movement>(m, (x) => x, carry),
  ]
  return (
    <DataTable
      label="Hesap Hareketleri"
      {...view}
      columns={columns}
      rows={entries}
      rowKey={(r) => r.id}
      rowHref={(r) => (demoTables.includes(r.table) ? demoUrl(r.path) : undefined)}
      search={(e) => [e.side, fmt(e.date), money(rowTotal(e.row))].join(' ')}
      date={(x) => x.date}
      dateLabel="İşlem tarihi"
      openingLabel={(from) => (carry(from) ? (from ? 'Devreden Bakiye' : 'Açılış Bakiyesi') : '')}
      summaryLabel="Dönem Toplamı"
      // A custom header suppresses DataTable's default CSV action in the footer.
      header={() => null}
      filters={[
        {
          key: 'kind',
          label: 'İşlem türü',
          options: [['', 'Tümü'], ...kinds],
          match: (x, v) => x.kind === v,
        },
        {
          key: 'side',
          label: party ? 'Yön' : 'Bakiyeye etkisi',
          options: party
            ? [['', 'Tümü'], 'Borç', 'Alacak']
            : [
                ['', 'Tümü'],
                ['posted', 'Yalnız hesap hareketleri'],
                'Borç',
                'Alacak',
                ['other', 'Bakiyeyi etkilemeyenler'],
              ],
          match: (x, v) => (v === 'posted' ? !!x.side : v === 'other' ? !x.side : x.side === v),
        },
      ]}
    />
  )
}

export function Contact({ row: x }: { row: Row }) {
  const { route, books, rows, fx, money, balance, go } = useDemo()
  const tab = route.query.get('tab') === 'details' ? 'details' : 'activity'
  const sales = rows(invoices[0]).filter((r) => r.party === x.id)
  const date = today()
  const overdue = amountSum(sales, (r) => (r.due && r.due < date ? books.open(invoices[0], r) : 0))
  const curr = fx.code(x.id)
  const note = x.internalNote || x.note
  return (
    <>
      <Grid variant="stats">
        <StatCard label="Cari bakiyesi" value={balance(books.party(x.id))} />
        <StatCard label="Satış toplamı" value={money(amountSum(sales, (r) => r.amount))} />
        <StatCard label="Vadesi geçen fatura bakiyesi" value={money(overdue)} />
        {curr !== 'TRY' && (
          <StatCard
            label="Döviz bakiyesi"
            href="/reports/fx-balances"
            value={fx.balanceText(fx.native(x.id), curr)}
          />
        )}
      </Grid>
      <div className="bordered-tabs detail-navigation">
        <Tabs
          label="Cari görünümü"
          value={tab}
          onChange={(next) =>
            go(pathFor('cariler', x.id) + (next === 'details' ? '?tab=details' : ''), undefined, true)
          }
          items={[
            { value: 'activity', label: 'Hesap Hareketleri' },
            { value: 'details', label: 'Cari Detayları' },
          ]}
        />
      </div>
      <section hidden={tab !== 'details'}>
        <Grid variant="details">
          <Card title="Cari bilgileri">
            <InfoGrid
              items={[
                ['Ad / Unvan', x.name],
                ['Kısa ad', x.alias || '—'],
                ['Kod', x.code || '—'],
                ['Grup', x.group || '—'],
                ['Vergi no', x.taxNumber || '—'],
              ]}
            />
          </Card>
          <Card title="İletişim ve adresler">
            <InfoGrid
              items={[
                ['Telefon', x.phone || '—'],
                ['E-posta', x.email || '—'],
                ['Fatura adresi', x.billing || '—'],
                ['Sevk adresi', x.shipping || '—'],
              ]}
            />
          </Card>
          <Card title="Hesap bilgileri">
            <InfoGrid
              items={[
                ['Para birimi', curr],
                ['Açılış bakiyesi', balance(x.opening || 0)],
                ['Kredi limiti', x.limit ? money(x.limit) : '—'],
                ['Dövizli açılış', curr !== 'TRY' && fx.balanceText(x.foreignOpening || 0, curr)],
                ['Açılış kuru', curr !== 'TRY' && books.quantity(x.openingRate)],
                ['IBAN', x.iban],
              ]}
            />
          </Card>
        </Grid>
        {note && (
          <Card className="no-print text-block" title="İç not">
            {note}
          </Card>
        )}
      </section>
      <section hidden={tab !== 'activity'}>
        <Activity party row={x} />
      </section>
    </>
  )
}
